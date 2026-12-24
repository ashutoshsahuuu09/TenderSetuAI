import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from pymongo.database import Database

from app.api.deps import get_current_user
from app.core.config import settings
from app.db import find_documents, get_db, get_document, insert_document, replace_document
from app.models import Tender, User, Workspace, WorkspaceDocument
from app.schemas.ai import ChecklistRequest
from app.schemas.workspace import WorkspaceCreate, WorkspaceOut, WorkspaceUpdate
from app.services.ai_analysis import make_checklist

router = APIRouter(prefix="/workspaces", tags=["workspaces"])


def owned_workspace(workspace_id: uuid.UUID, user: User, db: Database) -> Workspace:
    workspace = get_document(db, Workspace, workspace_id)
    if not workspace or workspace.user_id != user.id:
        raise HTTPException(status_code=404, detail="Workspace not found")
    return workspace


@router.post("", response_model=WorkspaceOut, status_code=status.HTTP_201_CREATED)
def create_workspace(payload: WorkspaceCreate, user: User = Depends(get_current_user),
                     db: Database = Depends(get_db)):
    if payload.tender_id and not get_document(db, Tender, payload.tender_id):
        raise HTTPException(status_code=404, detail="Tender not found")
    workspace = Workspace(user_id=user.id, **payload.model_dump(mode="python"))
    return insert_document(db, workspace)


@router.get("", response_model=list[WorkspaceOut])
def list_workspaces(user: User = Depends(get_current_user), db: Database = Depends(get_db)):
    return find_documents(db, Workspace, {"user_id": str(user.id)}, [("updated_at", -1)])


@router.get("/{workspace_id}", response_model=WorkspaceOut)
def get_workspace(workspace_id: uuid.UUID, user: User = Depends(get_current_user),
                  db: Database = Depends(get_db)):
    return owned_workspace(workspace_id, user, db)


@router.put("/{workspace_id}", response_model=WorkspaceOut)
def update_workspace(workspace_id: uuid.UUID, payload: WorkspaceUpdate,
                     user: User = Depends(get_current_user), db: Database = Depends(get_db)):
    workspace = owned_workspace(workspace_id, user, db)
    workspace = workspace.model_copy(update=payload.model_dump(exclude_unset=True, mode="python"))
    return replace_document(db, workspace)


@router.post("/{workspace_id}/documents", status_code=status.HTTP_201_CREATED)
async def upload_document(workspace_id: uuid.UUID, file: UploadFile = File(...),
                          user: User = Depends(get_current_user), db: Database = Depends(get_db)):
    owned_workspace(workspace_id, user, db)
    contents = await file.read(10 * 1024 * 1024 + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Uploaded files must be 10 MB or smaller")
    original_name = Path(file.filename or "document").name[:255]
    stored_name = f"{uuid.uuid4().hex}{Path(original_name).suffix[:20]}"
    directory = Path(settings.upload_directory)
    directory.mkdir(parents=True, exist_ok=True)
    (directory / stored_name).write_bytes(contents)
    document = WorkspaceDocument(
        workspace_id=workspace_id,
        original_filename=original_name,
        stored_filename=stored_name,
        media_type=file.content_type,
        size_bytes=len(contents),
    )
    insert_document(db, document)
    return {"id": str(document.id), "workspace_id": str(workspace_id),
            "filename": document.original_filename, "size_bytes": document.size_bytes}


@router.post("/{workspace_id}/checklist")
def workspace_checklist(workspace_id: uuid.UUID, payload: ChecklistRequest,
                        user: User = Depends(get_current_user), db: Database = Depends(get_db)):
    workspace = owned_workspace(workspace_id, user, db)
    workspace = workspace.model_copy(update={"checklist": "\n".join(make_checklist(payload.requirements))})
    replace_document(db, workspace)
    return {"items": workspace.checklist.splitlines()}
