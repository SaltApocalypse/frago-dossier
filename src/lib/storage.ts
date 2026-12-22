import { create } from "zustand";

// 编辑状态仍由 React / Zustand 持有。浏览器拒绝存储时只关闭持久化。
export const useStorageWarning = create<boolean>(() => false);

export const safeStorage = {
  getItem(key: string) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      useStorageWarning.setState(true);
      return null;
    }
  },
  setItem(key: string, value: string) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      useStorageWarning.setState(true);
    }
  },
  removeItem(key: string) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      useStorageWarning.setState(true);
    }
  },
};
