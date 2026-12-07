import os
import re
from io import BytesIO
from pathlib import Path as FilePath
from typing import Any

from fastapi import FastAPI, HTTPException, Path, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, ConfigDict, Field
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from PIL import Image, ImageDraw, ImageFont

from app.sharepoint_service import (
    SharePointServiceError,
    create_item,
    get_item,
    get_items,
    get_source_columns,
    get_source_metadata,
    update_item,
)
from app.sharepoint_sources import SourceOperationNotAllowed, UnknownSharePointSource

app = FastAPI(title="Blueprint SharePoint API", version="1.0.0")
MAX_BODY_BYTES = 1_000_000

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        os.getenv("FRONTEND_ORIGIN", "http://localhost:5173"),
        "http://127.0.0.1:5173",
        "http://localhost:5173",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Accept", "Content-Type"],
)


class FieldsPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")
    fields: dict[str, Any] = Field(min_length=1, max_length=100)


class SynopsisReportPayload(BaseModel):
    model_config = ConfigDict(extra="allow")
    title: str = ""
    submission_id: str | int
    record: dict[str, Any] = Field(default_factory=dict)


@app.middleware("http")
async def limit_write_body(request, call_next):
    if request.method in {"POST", "PATCH"} and request.url.path.startswith("/api/sharepoint/"):
        try:
            body = await request.body()
        except Exception:
            return _error_response(400, "Could not read request body.")
        if len(body) > MAX_BODY_BYTES:
            return _error_response(413, "Request body exceeds the 1 MB limit.")
        async def replay_body():
            return {"type": "http.request", "body": body, "more_body": False}

        request._receive = replay_body
    return await call_next(request)


def _error_response(status_code: int, detail: str):
    from fastapi.responses import JSONResponse

    return JSONResponse(status_code=status_code, content={"detail": detail})


def _raise_source_error(error: Exception) -> None:
    if isinstance(error, UnknownSharePointSource):
        raise HTTPException(status_code=404, detail=str(error)) from error
    if isinstance(error, SourceOperationNotAllowed):
        raise HTTPException(status_code=405, detail=str(error)) from error
    if isinstance(error, SharePointServiceError):
        raise HTTPException(status_code=error.status_code, detail=str(error)) from error
    raise error


# TODO: Validate a signed-in user's access token and enforce role-based write authorization before deployment.


@app.get("/")
async def root() -> dict[str, str]:
    return {"status": "running", "service": "Blueprint SharePoint API"}


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "healthy"}


@app.post("/api/reports/synopsis")
async def generate_synopsis_report(payload: SynopsisReportPayload):
    template_path = FilePath(__file__).resolve().parent / "templates" / "Synopsis.docx"
    if not template_path.is_file():
        raise HTTPException(status_code=500, detail="The Synopsis Word template is missing.")

    record = payload.record

    def get_answer(*keys: str) -> str:
        for key in keys:
            value = record.get(key)
            if isinstance(value, list):
                value = "; ".join(str(item).strip() for item in value if str(item).strip())
            if value is not None and str(value).strip():
                return str(value).strip()
        return ""

    title = payload.title or get_answer("title") or f"Decision Framework Record #{payload.submission_id}"
    problem = get_answer(
        "field213WhatIsTheTransportationProblemYouAreTryingToSolve",
        "whatIsTheTransportationProblemYouAreTryingToSolve",
    )
    solution = get_answer(
        "field717DescribeTheProposedTechnologySolutionToTheStatedProblem",
        "describeTheProposedTechnologySolutionToTheStatedProblem",
    )
    evidence = get_answer("field314IsThereDataOrDocumentedEvidenceThatConfirmsThisProblemExists")
    evidence_details = get_answer(
        "field414aIfYesWhatDoesTheEvidenceShowAboutTheFrequencySeverityOrBreadthOfTheProblem"
    )
    requester_office = get_answer("field112OfficeOfRequester")
    affected = get_answer("field515WhoIsAffectedByThisProblemAndHow")
    impetus = get_answer(
        "field616WhatIsTheImpetusForSolvingThisProblemNowieARegulationRequiringComplianceASynergyWithAnotherInvestment"
    )
    deployment = get_answer("field1421IsThisTechnologySolutionEnvisionedAsAPilotOrAFullDeployment")
    benefits = get_answer("field1923WhatTypesOfBenefitsWouldThisTechnologyProvide")
    beneficiaries = get_answer("field2024WhoAreThePrimaryBeneficiariesOfThisTechnology")
    capital = get_answer("field2125WhatIsTheEstimatedUpfrontCapitalCostRangeForThisTechnology")
    operations = get_answer("field2226WhatIsTheEstimatedAnnualOperationsAndMaintenanceCostRangeForThisTechnology")
    strategic_goals = get_answer("field50312WhichOfGDOTsGoalsDoesThisSolutionAlignWithScore")
    priorities = get_answer(
        "field51313WhichOfGDOTsPrioritiesFromTheStatewideStrategicTransportationPlanSSTPSWTPDoesTheSolutionAlignWithScore"
    )
    implementation = get_answer(
        "field3132WhatIsTheEstimatedTimelineForImplementationpotentialStartDateAndOverallDurationAnticipatedFromApprovalThroughToDeployment"
    )
    risks = get_answer(
        "field78328DevelopARiskAndMitigationRegisterForThisTechnologySolutionBasedOnTheFindingsFrom31To327",
        "developARiskAndMitigationRegisterForThisTechnologySolutionBasedOnTheFindingsFrom31To321",
    )
    executive_learning = [
        get_answer(
            "field1521aIfThisIsAFullDeploymentDescribeAnyRelevantPastPilotsOrDeploymentsCompletedByGDOTOrPeerAgenciesAndApplicableLessonsLearned"
        ),
        get_answer("field3837DescribeHowThisTechnologySolutionAlignsWithGDOTITsStrategicPlanScore"),
        get_answer("field54316CanABaselineBeEstablishedToMeasurePerformanceBeforeAndAfterImplementationScore"),
        get_answer("field61319DoesGDOTHaveTheKnowledgeAndTrainingNeededToManageThisTechnologyTodayScore"),
    ]

    benefit_count = len([item for item in re.split(r"[;,]", benefits) if item.strip()]) if benefits else 0
    goal_count = len([item for item in re.split(r"[;,]", strategic_goals) if item.strip()]) if strategic_goals else 0
    priority_count = len([item for item in re.split(r"[;,]", priorities) if item.strip()]) if priorities else 0

    document = Document(template_path)

    # Keep the template cover page and its existing page break. Remove all template
    # placeholder content after that break so Executive Summary begins on page 2.
    break_found = False
    paragraphs_after_break = []
    for paragraph in document.paragraphs:
        if break_found:
            paragraphs_after_break.append(paragraph)
        elif "w:br" in paragraph._p.xml:
            break_found = True
    for paragraph in paragraphs_after_break:
        paragraph._element.getparent().remove(paragraph._element)

    def set_cell_shading(cell, fill: str) -> None:
        tc_pr = cell._tc.get_or_add_tcPr()
        shd = tc_pr.find(qn("w:shd"))
        if shd is None:
            shd = OxmlElement("w:shd")
            tc_pr.append(shd)
        shd.set(qn("w:fill"), fill)

    def set_cell_margins(cell, top=100, start=140, bottom=100, end=140) -> None:
        tc = cell._tc
        tc_pr = tc.get_or_add_tcPr()
        tc_mar = tc_pr.first_child_found_in("w:tcMar")
        if tc_mar is None:
            tc_mar = OxmlElement("w:tcMar")
            tc_pr.append(tc_mar)
        for margin, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
            node = tc_mar.find(qn(f"w:{margin}"))
            if node is None:
                node = OxmlElement(f"w:{margin}")
                tc_mar.append(node)
            node.set(qn("w:w"), str(value))
            node.set(qn("w:type"), "dxa")

    def create_submission_dashboard() -> BytesIO:
        image = Image.new("RGB", (1600, 980), "white")
        draw = ImageDraw.Draw(image)
        try:
            font_title = ImageFont.truetype("segoeuib.ttf", 42)
            font_card_label = ImageFont.truetype("segoeui.ttf", 20)
            font_card_value = ImageFont.truetype("segoeuib.ttf", 38)
            font_section = ImageFont.truetype("segoeuib.ttf", 28)
            font_body = ImageFont.truetype("segoeui.ttf", 20)
            font_small = ImageFont.truetype("segoeui.ttf", 16)
        except OSError:
            font_title = font_card_label = font_card_value = font_section = font_body = font_small = ImageFont.load_default()

        draw.rounded_rectangle((0, 0, 1600, 980), radius=24, fill="#FFFFFF", outline="#C7D2DF", width=3)
        draw.text((55, 38), "SUBMISSION PERFORMANCE DASHBOARD", fill="#045594", font=font_title)
        draw.rectangle((55, 96, 1545, 100), fill="#F0B31D")

        cards = [
            ("Benefit Areas", str(benefit_count), "#045594"),
            ("Strategic Goals", str(goal_count), "#13784B"),
            ("SSTP / SWTP", str(priority_count), "#F0B31D"),
            ("Risk Register", "Provided" if risks else "Pending", "#17212B"),
        ]
        card_width = 350
        for index, (label, value, color) in enumerate(cards):
            left = 55 + index * 374
            draw.rounded_rectangle((left, 125, left + card_width, 270), radius=18, fill=color)
            draw.text((left + 24, 150), label.upper(), fill="white" if color != "#F0B31D" else "#17212B", font=font_card_label)
            draw.text((left + 24, 194), value, fill="white" if color != "#F0B31D" else "#17212B", font=font_card_value)

        draw.rounded_rectangle((55, 310, 1030, 910), radius=22, fill="#F7F9FC", outline="#CFD8E3", width=2)
        draw.text((85, 340), "SUBMISSION ALIGNMENT", fill="#17212B", font=font_section)
        bars = [
            ("Benefit Areas", benefit_count, "#045594"),
            ("Strategic Goals", goal_count, "#13784B"),
            ("SSTP / SWTP", priority_count, "#F0B31D"),
        ]
        maximum = max([value for _, value, _ in bars] + [1])
        for index, (label, value, color) in enumerate(bars):
            y = 430 + index * 130
            draw.text((85, y), label, fill="#334155", font=font_body)
            bar_left = 390
            bar_width = int(500 * value / maximum)
            draw.rounded_rectangle((bar_left, y - 4, bar_left + 500, y + 48), radius=24, fill="#E5ECF3")
            if bar_width:
                draw.rounded_rectangle((bar_left, y - 4, bar_left + bar_width, y + 48), radius=24, fill=color)
            draw.text((bar_left + bar_width + 18 if bar_width + 18 < 500 else bar_left + 510, y + 5), str(value), fill="#17212B", font=font_card_value)

        draw.rounded_rectangle((1070, 310, 1545, 910), radius=22, fill="#F7F9FC", outline="#CFD8E3", width=2)
        draw.text((1100, 340), "READINESS", fill="#17212B", font=font_section)
        center_x, center_y, radius = 1308, 585, 160
        draw.ellipse((center_x - radius, center_y - radius, center_x + radius, center_y + radius), fill="#DFE6EE")
        readiness_color = "#13784B" if risks else "#F0B31D"
        draw.arc((center_x - radius, center_y - radius, center_x + radius, center_y + radius), start=-90, end=(270 if risks else 20), fill=readiness_color, width=52)
        draw.ellipse((center_x - 92, center_y - 92, center_x + 92, center_y + 92), fill="#F7F9FC")
        status = "READY" if risks else "PENDING"
        draw.text((center_x - 70, center_y - 26), status, fill="#045594", font=font_section)
        draw.text((1100, 770), "Risk and mitigation register", fill="#334155", font=font_body)
        draw.text((1100, 815), "Documented" if risks else "Requires follow-up", fill=readiness_color, font=font_card_value)

        chart_output = BytesIO()
        image.save(chart_output, format="PNG")
        chart_output.seek(0)
        return chart_output

    def style_heading(paragraph, size=26, color="045594") -> None:
        paragraph.alignment = WD_ALIGN_PARAGRAPH.LEFT
        for run in paragraph.runs:
            run.font.name = "Aptos Display"
            run.font.size = Pt(size)
            run.font.bold = True
            run.font.color.rgb = RGBColor.from_string(color)

    heading = document.add_heading("Executive Summary", level=1)
    style_heading(heading)

    accent = document.add_table(rows=1, cols=2)
    accent.alignment = WD_TABLE_ALIGNMENT.CENTER
    accent.autofit = False
    accent.columns[0].width = Inches(0.18)
    accent.columns[1].width = Inches(6.65)
    set_cell_shading(accent.cell(0, 0), "F0B31D")
    set_cell_shading(accent.cell(0, 1), "EAF2F8")
    set_cell_margins(accent.cell(0, 0), 40, 40, 40, 40)
    set_cell_margins(accent.cell(0, 1), 140, 180, 140, 180)
    accent.cell(0, 1).text = solution or problem or "No executive overview was provided."
    accent.cell(0, 1).vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    for paragraph in accent.cell(0, 1).paragraphs:
        for run in paragraph.runs:
            run.font.name = "Aptos"
            run.font.size = Pt(12)
            run.font.bold = True
            run.font.color.rgb = RGBColor(23, 33, 43)

    document.add_paragraph()
    dashboard = create_submission_dashboard()
    document.add_picture(dashboard, width=Inches(7.12))

    document.add_heading("Decision Highlights", level=2)
    highlights = document.add_table(rows=2, cols=2)
    highlights.alignment = WD_TABLE_ALIGNMENT.CENTER
    highlights.style = "Table Grid"
    highlight_items = [
        ("SUBMITTED IDEA", solution or "Not provided"),
        ("TRANSPORTATION NEED", problem or "Not provided"),
        ("DEPLOYMENT", deployment or "Not provided"),
        ("PRIMARY BENEFICIARY", beneficiaries or "Not provided"),
    ]
    for index, (label, value) in enumerate(highlight_items):
        row, col = divmod(index, 2)
        cell = highlights.cell(row, col)
        set_cell_shading(cell, "F7F9FC")
        set_cell_margins(cell, 120, 150, 120, 150)
        cell.text = ""
        label_run = cell.add_paragraph().add_run(label)
        label_run.bold = True
        label_run.font.size = Pt(9)
        label_run.font.color.rgb = RGBColor(4, 85, 148)
        value_run = cell.add_paragraph().add_run(value)
        value_run.font.size = Pt(10)
        value_run.font.color.rgb = RGBColor(23, 33, 43)

    document.add_heading("1. Organizational Structure", level=2)
    org_table = document.add_table(rows=4, cols=2)
    org_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    org_table.style = "Table Grid"
    org_items = [
        ("Requester / office", requester_office),
        ("Primary beneficiaries", beneficiaries),
        ("Implementation timeline", implementation),
        ("Key learning", executive_learning[0] or executive_learning[1] or "Not provided"),
    ]
    for row, (label, value) in enumerate(org_items):
        org_table.cell(row, 0).text = label
        org_table.cell(row, 1).text = value or "Not provided"
        set_cell_shading(org_table.cell(row, 0), "045594")
        org_table.cell(row, 0).paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
        org_table.cell(row, 0).paragraphs[0].runs[0].font.bold = True

    document.add_heading("2. Funding Strategy", level=2)
    funding_table = document.add_table(rows=4, cols=2)
    funding_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    funding_table.style = "Table Grid"
    funding_items = [
        ("Upfront capital", capital or "Not provided"),
        ("Annual operations", operations or "Not provided"),
        ("Strategic goals", strategic_goals or "Not provided"),
        ("SSTP / SWTP priorities", priorities or "Not provided"),
    ]
    for row, (label, value) in enumerate(funding_items):
        funding_table.cell(row, 0).text = label
        funding_table.cell(row, 1).text = value
        set_cell_shading(funding_table.cell(row, 0), "13784B")
        funding_table.cell(row, 0).paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
        funding_table.cell(row, 0).paragraphs[0].runs[0].font.bold = True

    document.add_heading("Overall Summary and Conclusion", level=2)
    conclusion = (
        f"{solution or 'This submission'} addresses {problem or 'the stated transportation need'}, "
        f"with {benefit_count} identified benefit area(s). "
        f"{'A risk and mitigation register is included.' if risks else 'A risk and mitigation review remains pending.'}"
    )
    conclusion_paragraph = document.add_paragraph(conclusion)
    conclusion_paragraph.paragraph_format.left_indent = Inches(0.25)
    conclusion_paragraph.paragraph_format.right_indent = Inches(0.25)

    document.add_page_break()
    appendix_heading = document.add_heading("Complete Submission Responses", level=1)
    style_heading(appendix_heading, 22)
    question_labels = payload.model_extra.get("questionLabels", {}) if payload.model_extra else {}
    answered_keys = [key for key, value in record.items() if str(value).strip()]
    response_table = document.add_table(rows=1, cols=2)
    response_table.style = "Table Grid"
    response_table.rows[0].cells[0].text = "Question"
    response_table.rows[0].cells[1].text = "Response"
    for key in answered_keys:
        label = question_labels.get(key, key)
        value = record.get(key)
        if isinstance(value, list):
            value = "; ".join(str(item).strip() for item in value if str(item).strip())
        row = response_table.add_row()
        row.cells[0].text = str(label)
        row.cells[1].text = str(value or "").strip()

    output = BytesIO()
    document.save(output)
    output.seek(0)
    safe_name = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-") or "submission"
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}-synopsis.docx"'},
    )


@app.get("/api/sharepoint/{source_key}/items")
def read_sharepoint_items(
    source_key: str,
    limit: int | None = Query(default=None, ge=1, le=50_000),
) -> dict[str, Any]:
    try:
        items = get_items(source_key)
        columns = get_source_columns(source_key)
        if limit is not None:
            items = items[:limit]
    except (UnknownSharePointSource, SourceOperationNotAllowed, SharePointServiceError) as error:
        _raise_source_error(error)
    return {"success": True, "source": source_key, "count": len(items), "items": items, "columns": columns}


@app.get("/api/sharepoint/{source_key}/items/{item_id}")
def read_sharepoint_item(
    source_key: str,
    item_id: str = Path(pattern=r"^\d{1,20}$"),
) -> dict[str, Any]:
    try:
        item = get_item(source_key, item_id)
        columns = get_source_columns(source_key)
    except (UnknownSharePointSource, SourceOperationNotAllowed, SharePointServiceError) as error:
        _raise_source_error(error)
    return {"success": True, "source": source_key, "item": item, "columns": columns}


@app.post("/api/sharepoint/{source_key}/items", status_code=201)
def create_sharepoint_item(source_key: str, payload: FieldsPayload) -> dict[str, Any]:
    try:
        item = create_item(source_key, payload.fields)
        columns = get_source_columns(source_key)
    except (UnknownSharePointSource, SourceOperationNotAllowed, SharePointServiceError) as error:
        _raise_source_error(error)
    return {"success": True, "source": source_key, "item": item, "columns": columns}


@app.patch("/api/sharepoint/{source_key}/items/{item_id}")
def update_sharepoint_item(
    source_key: str,
    payload: FieldsPayload,
    item_id: str = Path(pattern=r"^\d{1,20}$"),
) -> dict[str, Any]:
    try:
        item = update_item(source_key, item_id, payload.fields)
        columns = get_source_columns(source_key)
    except (UnknownSharePointSource, SourceOperationNotAllowed, SharePointServiceError) as error:
        _raise_source_error(error)
    return {"success": True, "source": source_key, "item": item, "columns": columns}


@app.get("/api/sharepoint/{source_key}/metadata")
def read_source_metadata(source_key: str) -> dict[str, Any]:
    if os.getenv("ENVIRONMENT", "development").casefold() != "development":
        raise HTTPException(status_code=404, detail="Source metadata is only available in development.")
    try:
        return get_source_metadata(source_key)
    except (UnknownSharePointSource, SourceOperationNotAllowed, SharePointServiceError) as error:
        _raise_source_error(error)