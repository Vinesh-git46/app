from dataclasses import dataclass


@dataclass(frozen=True)
class SharePointSource:
    display_name: str
    list_id: str
    source_type: str
    allowed_operations: frozenset[str]


SHAREPOINT_SOURCES: dict[str, SharePointSource] = {
    "decisionframeworkquestions": SharePointSource(
        "decisionframeworkquestions",
        "03e7548e-bc74-4e64-a41b-d124208415b8",
        "list",
        frozenset({"read", "create", "update"}),
    ),
    "blueprintquestions": SharePointSource(
        "blueprintquestions",
        "265815f4-8239-4f02-b47e-a83a68fc332d",
        "list",
        frozenset({"read"}),
    ),
    "knowledgesources": SharePointSource(
        "knowledgesources",
        "3f83ffc4-fa6a-4181-bc77-ced2a31d0067",
        "list",
        frozenset({"read", "create", "update"}),
    ),
    "questionknowledgemapping": SharePointSource(
        "questionknowledgemapping",
        "5d2fd0ba-1599-4e78-9ffd-fff4e4b9e8ea",
        "list",
        frozenset({"read", "create", "update"}),
    ),
    "assesmentsynopsis": SharePointSource(
        "assesmentsynopsis",
        "51a2e57a-e652-4cd2-bdce-d01d2ab1a3e1",
        "list",
        frozenset({"read"}),
    ),
    "pjsquestions": SharePointSource(
        "PJS_Questions",
        "f1b8e82f-c494-4873-91dc-a1377cf1d094",
        "list",
        frozenset({"read"}),
    ),
}


class UnknownSharePointSource(ValueError):
    pass


class SourceOperationNotAllowed(ValueError):
    pass


def get_source_config(source_key: str, operation: str | None = None) -> SharePointSource:
    if not isinstance(source_key, str) or source_key not in SHAREPOINT_SOURCES:
        raise UnknownSharePointSource("Unknown SharePoint source key.")
    config = SHAREPOINT_SOURCES[source_key]
    if operation is not None and operation not in config.allowed_operations:
        raise SourceOperationNotAllowed(
            f"Operation '{operation}' is not allowed for source '{source_key}'."
        )
    return config