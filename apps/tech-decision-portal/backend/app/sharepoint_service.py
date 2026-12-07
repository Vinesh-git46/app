import os
import re
import time
from functools import lru_cache
from pathlib import Path
from typing import Any
from urllib.parse import quote, urlsplit

import msal
import requests
from dotenv import load_dotenv

from app.sharepoint_sources import get_source_config

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

GRAPH_BASE_URL = "https://graph.microsoft.com/v1.0"
GRAPH_SCOPE = ["https://graph.microsoft.com/.default"]
ITEM_PAGE_SIZE = 200
MAX_WRITE_BODY_BYTES = 1_000_000
ITEM_ID_PATTERN = re.compile(r"^\d{1,20}$")
FIELD_NAME_PATTERN = re.compile(r"^[A-Za-z_][A-Za-z0-9_]{0,254}$")


class SharePointServiceError(RuntimeError):
    def __init__(self, status_code: int, message: str):
        super().__init__(message)
        self.status_code = status_code


def _required_settings() -> dict[str, str]:
    names = ("TENANT_ID", "CLIENT_ID", "CLIENT_SECRET", "SHAREPOINT_HOSTNAME", "SHAREPOINT_SITE_PATH")
    settings = {name: os.getenv(name, "").strip() for name in names}
    missing = [name for name, value in settings.items() if not value]
    if missing:
        raise SharePointServiceError(500, f"Missing backend environment variables: {', '.join(missing)}")

    hostname = settings["SHAREPOINT_HOSTNAME"]
    path = settings["SHAREPOINT_SITE_PATH"].strip("/")
    if "://" in hostname or "/" in hostname or not path or any(part in {".", ".."} for part in path.split("/")):
        raise SharePointServiceError(500, "Invalid SharePoint hostname or site path configuration.")
    settings["SHAREPOINT_SITE_PATH"] = path
    return settings


@lru_cache(maxsize=1)
def _application(tenant_id: str, client_id: str, client_secret: str) -> msal.ConfidentialClientApplication:
    return msal.ConfidentialClientApplication(
        client_id=client_id,
        authority=f"https://login.microsoftonline.com/{tenant_id}",
        client_credential=client_secret,
    )


def _get_access_token(settings: dict[str, str]) -> str:
    result = _application(settings["TENANT_ID"], settings["CLIENT_ID"], settings["CLIENT_SECRET"])
    token_result = result.acquire_token_for_client(scopes=GRAPH_SCOPE)
    access_token = token_result.get("access_token")
    if not access_token:
        error_code = token_result.get("error", "unknown_error")
        status_code = 403 if error_code in {"unauthorized_client", "invalid_scope"} else 401
        raise SharePointServiceError(status_code, f"Microsoft Graph token request failed ({error_code}).")
    return access_token


def _graph_error(response: requests.Response) -> SharePointServiceError:
    try:
        graph_error = response.json().get("error", {})
    except (ValueError, AttributeError):
        graph_error = {}
    code = graph_error.get("code", "unknown_error")
    message = graph_error.get("message", "Microsoft Graph rejected the request.")
    status_code = response.status_code if response.status_code in {400, 401, 403, 404, 409, 422, 429} else 502
    return SharePointServiceError(status_code, f"Microsoft Graph {code}: {message}")


def _graph_request(
    method: str,
    url: str,
    headers: dict[str, str],
    *,
    params: dict[str, str] | None = None,
    json_body: dict[str, Any] | None = None,
) -> dict[str, Any] | None:
    for attempt in range(3):
        try:
            response = requests.request(method, url, headers=headers, params=params, json=json_body, timeout=30)
        except requests.RequestException as error:
            raise SharePointServiceError(502, "Could not reach Microsoft Graph.") from error
        if response.status_code != 429 or attempt == 2:
            break
        retry_after = response.headers.get("Retry-After", "1")
        try:
            delay = min(max(float(retry_after), 0), 5)
        except ValueError:
            delay = 1
        time.sleep(delay)

    if not response.ok:
        raise _graph_error(response)
    if response.status_code == 204:
        return None
    try:
        return response.json()
    except ValueError as error:
        raise SharePointServiceError(502, "Microsoft Graph returned an invalid JSON response.") from error


def _headers(settings: dict[str, str]) -> dict[str, str]:
    return {"Authorization": f"Bearer {_get_access_token(settings)}", "Accept": "application/json"}


@lru_cache(maxsize=1)
def get_site_id() -> str:
    settings = _required_settings()
    hostname = quote(settings["SHAREPOINT_HOSTNAME"], safe="")
    site_path = quote(settings["SHAREPOINT_SITE_PATH"], safe="/")
    url = f"{GRAPH_BASE_URL}/sites/{hostname}:/{site_path}"
    site = _graph_request("GET", url, _headers(settings)) or {}
    site_id = site.get("id")
    if not site_id:
        raise SharePointServiceError(502, "Microsoft Graph did not return the configured SharePoint site ID.")
    return str(site_id)


def _source_list_url(source_key: str) -> str:
    config = get_source_config(source_key)
    return f"{GRAPH_BASE_URL}/sites/{quote(get_site_id(), safe=',')}/lists/{quote(config.list_id, safe='')}"


def _source_metadata(source_key: str, headers: dict[str, str]) -> dict[str, Any]:
    config = get_source_config(source_key)
    metadata = _graph_request("GET", _source_list_url(source_key), headers) or {}
    display_name = str(metadata.get("displayName", ""))
    if display_name.casefold() != config.display_name.casefold():
        raise SharePointServiceError(500, f"Configured source '{source_key}' resolved to an unexpected SharePoint list.")
    return metadata


def _collection(url: str, headers: dict[str, str], params: dict[str, str] | None = None) -> list[dict[str, Any]]:
    values: list[dict[str, Any]] = []
    next_url: str | None = url
    next_params = params
    while next_url:
        page = _graph_request("GET", next_url, headers, params=next_params) or {}
        values.extend(item for item in page.get("value", []) if isinstance(item, dict))
        next_url = page.get("@odata.nextLink")
        next_params = None
        if next_url:
            parsed = urlsplit(next_url)
            if parsed.scheme != "https" or parsed.hostname != "graph.microsoft.com" or not parsed.path.startswith("/v1.0/"):
                raise SharePointServiceError(502, "Microsoft Graph returned an invalid pagination URL.")
    return values


def _item_response(item: dict[str, Any]) -> dict[str, Any]:
    return {"id": str(item.get("id", "")), "fields": item.get("fields") or {}}


def get_items(source_key: str) -> list[dict[str, Any]]:
    get_source_config(source_key, "read")
    settings = _required_settings()
    headers = _headers(settings)
    metadata = _source_metadata(source_key, headers)
    url = f"{_source_list_url(source_key)}/items"
    items = _collection(url, headers, {"$expand": "fields", "$top": str(ITEM_PAGE_SIZE)})
    return [_item_response(item) for item in items]


def get_source_columns(source_key: str) -> list[dict[str, str]]:
    get_source_config(source_key, "read")
    settings = _required_settings()
    columns = _columns(source_key, _headers(settings))
    return [
        {"name": str(column.get("name", "")), "displayName": str(column.get("displayName", ""))}
        for column in columns
    ]


def get_item(source_key: str, item_id: str) -> dict[str, Any]:
    get_source_config(source_key, "read")
    if not ITEM_ID_PATTERN.fullmatch(item_id):
        raise SharePointServiceError(422, "SharePoint item ID must be numeric.")
    settings = _required_settings()
    headers = _headers(settings)
    _source_metadata(source_key, headers)
    url = f"{_source_list_url(source_key)}/items/{quote(item_id, safe='')}"
    item = _graph_request("GET", url, headers, params={"$expand": "fields"}) or {}
    return _item_response(item)


def _columns(source_key: str, headers: dict[str, str]) -> list[dict[str, Any]]:
    _source_metadata(source_key, headers)
    return _collection(f"{_source_list_url(source_key)}/columns", headers, {"$top": "999"})


def _resolve_fields(source_key: str, fields: dict[str, Any], headers: dict[str, str]) -> dict[str, Any]:
    if not isinstance(fields, dict) or not fields:
        raise SharePointServiceError(422, "The fields property must be a non-empty object.")
    if len(fields) > 100 or len(str(fields).encode("utf-8")) > MAX_WRITE_BODY_BYTES:
        raise SharePointServiceError(413, "SharePoint fields exceed the request size limit.")

    columns = _columns(source_key, headers)
    resolved: dict[str, Any] = {}
    for requested_name, value in fields.items():
        if not isinstance(requested_name, str) or not FIELD_NAME_PATTERN.fullmatch(requested_name):
            raise SharePointServiceError(422, "SharePoint field names must be valid internal or display names.")
        wants_lookup_id = requested_name.casefold().endswith("lookupid")
        lookup_base = requested_name[:-8] if wants_lookup_id else requested_name
        column = next((
            item for item in columns
            if str(item.get("name", "")).casefold() == lookup_base.casefold()
            or str(item.get("displayName", "")).casefold() == lookup_base.casefold()
        ), None)
        if not column:
            raise SharePointServiceError(422, f"Field '{requested_name}' is not configured on source '{source_key}'.")
        if column.get("hidden") or column.get("readOnly"):
            raise SharePointServiceError(422, f"Field '{requested_name}' is read-only on source '{source_key}'.")
        if requested_name.casefold() in {"id", "created", "modified", "author", "editor", "contenttypeid"}:
            raise SharePointServiceError(422, f"Field '{requested_name}' cannot be written.")

        column_name = str(column.get("name", ""))
        output_name = f"{column_name}LookupId" if wants_lookup_id else column_name
        if wants_lookup_id:
            if "lookup" not in column:
                raise SharePointServiceError(422, f"Field '{requested_name}' is not a lookup field.")
            if isinstance(value, dict):
                value = value.get("id", value.get("lookupId"))
        if "boolean" in column and isinstance(value, str):
            value = value.strip().casefold() in {"yes", "true", "1"}
        if ("number" in column or "currency" in column) and isinstance(value, str) and value.strip():
            try:
                value = float(value)
            except ValueError as error:
                raise SharePointServiceError(422, f"Field '{requested_name}' must be numeric.") from error
        choice = column.get("choice")
        if isinstance(choice, dict) and choice.get("allowMultipleSelection"):
            if isinstance(value, str):
                value = [item.strip() for item in value.split(";") if item.strip()]
            elif value is not None and not isinstance(value, list):
                value = [str(value)]
        if isinstance(value, (dict,)) and not wants_lookup_id:
            raise SharePointServiceError(422, f"Field '{requested_name}' must be a scalar value or array.")
        resolved[output_name] = value
    return resolved


def create_item(source_key: str, fields: dict[str, Any]) -> dict[str, Any]:
    get_source_config(source_key, "create")
    settings = _required_settings()
    headers = {**_headers(settings), "Content-Type": "application/json"}
    resolved = _resolve_fields(source_key, fields, headers)
    item = _graph_request("POST", f"{_source_list_url(source_key)}/items", headers, json_body={"fields": resolved}) or {}
    item_id = str(item.get("id", ""))
    if item_id and not item.get("fields"):
        return get_item(source_key, item_id)
    return _item_response(item)


def update_item(source_key: str, item_id: str, fields: dict[str, Any]) -> dict[str, Any]:
    get_source_config(source_key, "update")
    if not ITEM_ID_PATTERN.fullmatch(item_id):
        raise SharePointServiceError(422, "SharePoint item ID must be numeric.")
    settings = _required_settings()
    headers = {**_headers(settings), "Content-Type": "application/json"}
    resolved = _resolve_fields(source_key, fields, headers)
    url = f"{_source_list_url(source_key)}/items/{quote(item_id, safe='')}/fields"
    _graph_request("PATCH", url, headers, json_body=resolved)
    return get_item(source_key, item_id)


def get_source_metadata(source_key: str) -> dict[str, Any]:
    get_source_config(source_key, "read")
    settings = _required_settings()
    headers = _headers(settings)
    source = _source_metadata(source_key, headers)
    columns = _columns(source_key, headers)
    config = get_source_config(source_key)
    return {
        "source": source_key,
        "displayName": config.display_name,
        "type": config.source_type,
        "webUrl": source.get("webUrl"),
        "columns": [
            {
                "name": column.get("name"),
                "displayName": column.get("displayName"),
                "hidden": column.get("hidden", False),
                "readOnly": column.get("readOnly", False),
                "type": next((key for key in ("text", "number", "boolean", "choice", "lookup", "hyperlinkOrPicture", "dateTime") if key in column), None),
            }
            for column in columns
        ],
    }