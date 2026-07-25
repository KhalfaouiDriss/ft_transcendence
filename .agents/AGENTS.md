# Integration Rules

1. **Source of Truth**: Always read the `backend_source_of_truth.md` before making any changes related to frontend-backend integration.
2. **Backend Follows Frontend**: The backend should follow frontend requirements. If there is a mismatch between the frontend requirements and backend implementation, do NOT change the backend yourself. Instead, document exactly what is missing so it can be delivered to the backend developer to add.
3. **Approval First**: Explain the changes to the user first. Do not make any code changes for linkage until the user explicitly approves the plan.
4. **Service by Service**: The integration must be done one service at a time (e.g., Auth first, then another service).
