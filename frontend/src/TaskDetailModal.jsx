import { useState, useEffect } from "react";
import { updateTask, deleteTask, getComments, createComment, getLabels, addLabelToTask, removeLabelFromTask, getTaskActivities, createSubtask, updateSubtask, deleteSubtask } from "./api";
import { useToast } from "./Toast";

export default function TaskDetailModal({ task, users, isOwner, onClose, onUpdated }) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || "");
  const [status, setStatus] = useState(task.status);
  const [priority, setPriority] = useState(task.priority);
  const [dueDate, setDueDate] = useState(task.due_date || "");
  const [assigneeId, setAssigneeId] = useState(task.assignee_id ?? "");
  const [isSaving, setIsSaving] = useState(false);

  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [loadingComments, setLoadingComments] = useState(true);
  const [activities, setActivities] = useState([]);
  const [activeTab, setActiveTab] = useState("comments");
  const [subtasks, setSubtasks] = useState(task.subtasks || []);
  const [newSubtask, setNewSubtask] = useState("");

  const [allLabels, setAllLabels] = useState([]);
  const [taskLabels, setTaskLabels] = useState(task.labels || []);

  const { addToast } = useToast();

  const today = new Date().toLocaleDateString("en-CA");
  const isOverdue = dueDate && dueDate < today && status !== "done";

  useEffect(() => {
    loadComments();
    getTaskActivities(task.id).then(setActivities).catch(() => {});
    getLabels().then(setAllLabels).catch(() => {});
  }, [task.id]);

  async function loadComments() {
    try {
      setLoadingComments(true);
      const data = await getComments(task.id);
      setComments(data);
    } catch (err) {
      console.error("Failed to load comments", err);
    } finally {
      setLoadingComments(false);
    }
  }

  async function handleSaveField(changes) {
    try {
      setIsSaving(true);
      await updateTask(task.id, changes);
      addToast("Changes saved!", "success");
      getTaskActivities(task.id).then(setActivities).catch(() => {});
      onUpdated();
    } catch (err) {
      addToast(err.message || "Failed to update task", "error");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      await createComment(task.id, { content: newComment });
      setNewComment("");
      addToast("Comment posted", "success");
      await loadComments();
    } catch (err) {
      addToast(err.message || "Failed to post comment", "error");
    }
  }

  async function handleDelete() {
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    try {
      await deleteTask(task.id);
      addToast("Task deleted", "info");
      onUpdated();
      onClose();
    } catch (err) {
      addToast(err.message || "Failed to delete task", "error");
    }
  }

  async function handleToggleLabel(label) {
    const hasLabel = taskLabels.some((l) => l.id === label.id);
    try {
      let updated;
      if (hasLabel) {
        updated = await removeLabelFromTask(task.id, label.id);
      } else {
        updated = await addLabelToTask(task.id, label.id);
      }
      setTaskLabels(updated.labels || []);
      getTaskActivities(task.id).then(setActivities).catch(() => {});
      onUpdated(); 
    } catch (err) {
      addToast(err.message || "Failed to update label", "error");
    }
  }

  async function handleAddSubtask(e) {
    e.preventDefault();
    if (!newSubtask.trim()) return;
    try {
      const created = await createSubtask(task.id, { title: newSubtask });
      setSubtasks((prev) => [...prev, created]);
      setNewSubtask("");
      getTaskActivities(task.id).then(setActivities).catch(() => {});
      onUpdated();
    } catch (err) {
      addToast(err.message || "Failed to add subtask", "error");
    }
  }

  async function handleToggleSubtask(sub) {
    try {
      const updated = await updateSubtask(sub.id, { is_completed: !sub.is_completed });
      setSubtasks((prev) => prev.map((s) => (s.id === sub.id ? updated : s)));
      getTaskActivities(task.id).then(setActivities).catch(() => {});
      onUpdated();
    } catch (err) {
      addToast(err.message || "Failed to update subtask", "error");
    }
  }

  async function handleDeleteSubtask(subId) {
    try {
      await deleteSubtask(subId);
      setSubtasks((prev) => prev.filter((s) => s.id !== subId));
      getTaskActivities(task.id).then(setActivities).catch(() => {});
      onUpdated();
    } catch (err) {
      addToast(err.message || "Failed to delete subtask", "error");
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-header-left">
            <span className="modal-task-id">#{task.id}</span>
            <span className={`priority-pill priority-${priority}`}>
              {priority}
            </span>
            {isOverdue && (
              <span className="overdue-pill">⚠️ Overdue</span>
            )}
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div className="modal-main-col">
            <input
              className="modal-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => {
                if (title.trim() && title !== task.title) {
                  handleSaveField({ title });
                }
              }}
              placeholder="Task title..."
            />

            <div className="modal-section">
              <label className="modal-section-label">Description</label>
              <textarea
                className="modal-desc-input"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={() => {
                  if (description !== (task.description || "")) {
                    handleSaveField({ description: description || null });
                  }
                }}
                placeholder="Add a detailed description for this task..."
              />
            </div>

            {/* Subtasks / Checklist */}
            <div className="modal-section">
              <label className="modal-section-label">
                Subtasks ({subtasks.filter((s) => s.is_completed).length}/{subtasks.length})
              </label>
              {subtasks.length > 0 && (
                <div className="subtask-progress-bar">
                  <div
                    className="subtask-progress-fill"
                    style={{
                      width: `${Math.round((subtasks.filter((s) => s.is_completed).length / subtasks.length) * 100)}%`,
                    }}
                  />
                </div>
              )}
              <div className="subtasks-list">
                {subtasks.map((sub) => (
                  <div key={sub.id} className="subtask-item">
                    <label className="subtask-checkbox-label">
                      <input
                        type="checkbox"
                        checked={sub.is_completed}
                        onChange={() => handleToggleSubtask(sub)}
                      />
                      <span className={sub.is_completed ? "subtask-done" : ""}>{sub.title}</span>
                    </label>
                    <button
                      type="button"
                      className="subtask-delete-btn"
                      onClick={() => handleDeleteSubtask(sub.id)}
                      title="Delete subtask"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddSubtask} className="comment-form" style={{ marginTop: 8 }}>
                <input
                  type="text"
                  placeholder="Add a subtask..."
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                />
                <button type="submit" disabled={!newSubtask.trim()}>
                  Add
                </button>
              </form>
            </div>

            <div className="modal-section comments-section">
              <div className="modal-tabs">
                <button
                  type="button"
                  className={`modal-tab-btn ${activeTab === "comments" ? "active" : ""}`}
                  onClick={() => setActiveTab("comments")}
                >
                  Comments ({comments.length})
                </button>
                <button
                  type="button"
                  className={`modal-tab-btn ${activeTab === "activity" ? "active" : ""}`}
                  onClick={() => setActiveTab("activity")}
                >
                  Activity ({activities.length})
                </button>
              </div>

              {activeTab === "comments" ? (
                <>
                  <form onSubmit={handleAddComment} className="comment-form">
                    <input
                      type="text"
                      placeholder="Write a comment..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                    />
                    <button type="submit" disabled={!newComment.trim()}>
                      Post
                    </button>
                  </form>

                  <div className="comments-list">
                    {loadingComments ? (
                      <p className="subtle-text">Loading comments...</p>
                    ) : comments.length === 0 ? (
                      <p className="subtle-text">No comments yet. Start the conversation!</p>
                    ) : (
                      comments.map((c) => (
                        <div key={c.id} className="comment-bubble">
                          <div className="comment-avatar">
                            {c.user?.name ? c.user.name.charAt(0).toUpperCase() : "U"}
                          </div>
                          <div className="comment-content">
                            <div className="comment-meta">
                              <span className="comment-author">{c.user?.name ?? "User"}</span>
                              <span className="comment-time">
                                {c.created_at ? new Date(c.created_at).toLocaleDateString() : ""}
                              </span>
                            </div>
                            <p className="comment-text">{c.content}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              ) : (
                <div className="activity-list">
                  {activities.length === 0 ? (
                    <p className="subtle-text">No activity recorded yet.</p>
                  ) : (
                    activities.map((a) => (
                      <div key={a.id} className="activity-item">
                        <span className="activity-dot"></span>
                        <div className="activity-text">
                          <strong>{a.user?.name ?? "User"}</strong> {a.action}
                        </div>
                        <span className="activity-time">
                          {a.created_at ? new Date(a.created_at).toLocaleString() : ""}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="modal-side-col">
            <div className="property-group">
              <label>Status</label>
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  handleSaveField({ status: e.target.value });
                }}
              >
                <option value="todo">Todo</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>

            <div className="property-group">
              <label>Priority</label>
              <select
                value={priority}
                onChange={(e) => {
                  setPriority(e.target.value);
                  handleSaveField({ priority: e.target.value });
                }}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="property-group">
              <label>Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => {
                  const val = e.target.value || null;
                  setDueDate(e.target.value);
                  handleSaveField({ due_date: val });
                }}
              />
            </div>

            <div className="property-group">
              <label>Assignee</label>
              {isOwner ? (
                <select
                  value={assigneeId}
                  onChange={(e) => {
                    const val = e.target.value ? Number(e.target.value) : null;
                    setAssigneeId(e.target.value);
                    handleSaveField({ assignee_id: val });
                  }}
                >
                  <option value="">Unassigned</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="property-readonly">
                  {users.find((u) => u.id === task.assignee_id)?.name ?? "Unassigned"}
                </div>
              )}
            </div>

             
            <div className="property-group">
              <label>Labels</label>
              <div className="label-picker">
                {allLabels.map((lbl) => {
                  const active = taskLabels.some((l) => l.id === lbl.id);
                  return (
                    <span
                      key={lbl.id}
                      className={`label-chip label-chip-toggle ${active ? "label-chip-active" : ""}`}
                      style={{
                        backgroundColor: active ? lbl.color + "33" : "transparent",
                        color: lbl.color,
                        borderColor: lbl.color + "88",
                      }}
                      onClick={() => handleToggleLabel(lbl)}
                      title={active ? "Remove label" : "Add label"}
                    >
                      {active ? "✓ " : ""}{lbl.name}
                    </span>
                  );
                })}
              </div>
            </div>

            {isOwner && (
              <div className="property-group danger-zone">
                <button className="btn-danger" onClick={handleDelete}>
                  🗑️ Delete Task
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
