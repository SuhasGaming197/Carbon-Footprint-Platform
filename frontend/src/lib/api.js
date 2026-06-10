import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API_BASE = `${BACKEND_URL}/api`;

const client = axios.create({ baseURL: API_BASE, timeout: 30000 });

export const DEMO_USER_ID = "demo-user";

export const api = {
  bootstrapDemoUser: async () => {
    const { data } = await client.post(`/users/demo`);
    return data;
  },
  getUser: async (userId) => {
    const { data } = await client.get(`/users/${userId}`);
    return data;
  },
  updateUser: async (userId, patch) => {
    const { data } = await client.patch(`/users/${userId}`, patch);
    return data;
  },
  listEmissions: async () => {
    const { data } = await client.get(`/emissions`);
    return data;
  },
  logAction: async ({ userId, actionKey, quantity, date, note }) => {
    const { data } = await client.post(`/actions`, {
      user_id: userId,
      action_key: actionKey,
      quantity,
      date,
      note,
    });
    return data;
  },
  listActions: async (userId, { date, limit } = {}) => {
    const { data } = await client.get(`/actions`, {
      params: { user_id: userId, date, limit },
    });
    return data;
  },
  deleteAction: async (actionId) => {
    const { data } = await client.delete(`/actions/${actionId}`);
    return data;
  },
  getInsights: async (userId, { useLlm = true, date } = {}) => {
    const { data } = await client.get(`/insights/${userId}`, {
      params: { use_llm: useLlm, date },
    });
    return data;
  },
  getWeekly: async (userId) => {
    const { data } = await client.get(`/insights/${userId}/weekly`);
    return data;
  },
  getGamification: async (userId) => {
    const { data } = await client.get(`/gamification/${userId}`);
    return data;
  },
};

export default api;
