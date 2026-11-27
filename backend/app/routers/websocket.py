import json 
import asyncio
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter(tags=["WebSocket"])

class ConnectionManager:
  def __init__(self):
    self.active_connections: dict[int, list[WebSocket]] = {}
    self.loop = None

  async def connect(self, project_id: int, websocket: WebSocket):
    self.loop = asyncio.get_running_loop()
    await websocket.accept()

    if project_id not in self.active_connections:
          self.active_connections[project_id] = []
    self.active_connections[project_id].append(websocket)
    print(f"[WS] User connected to project {project_id}. Total: {len(self.active_connections[project_id])}")

  def disconnect(self, project_id: int, websocket: WebSocket):
      if project_id in self.active_connections:
        if websocket in self.active_connections[project_id]:
           self.active_connections[project_id].remove(websocket)
        if not self.active_connections[project_id]:
           del self.active_connections[project_id]
      print(f"[WS] User disconnected from project {project_id}")

  async def broadcast_to_project(self, project_id: int, message: dict):
    if project_id not in self.active_connections:
       return 

    dead_connections = []
    payload = json.dumps(message)

    for connection in self.active_connections[project_id]:
        try:
            await connection.send_text(payload)
        except Exception: 
            dead_connections.append(connection)

    for dead in dead_connections:
            self.disconnect(project_id, dead)

  def broadcast_sync(self, project_id: int, message: dict):
    """Sync routes (def update_task etc.) se safe broadcast call."""
    if project_id not in self.active_connections:
       return
    if self.loop and self.loop.is_running():
       asyncio.run_coroutine_threadsafe(self.broadcast_to_project(project_id, message), self.loop)

manager = ConnectionManager()

@router.websocket("/ws/projects/{project_id}")
async def project_websocket_endpoint(websocket: WebSocket, project_id: int):
    await manager.connect(project_id, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(project_id, websocket)