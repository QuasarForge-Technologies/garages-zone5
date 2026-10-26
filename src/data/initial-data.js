export const initialData = {
  members: [],
  applications: [],
  workshops: [],
  plots: [],
  bills: [],
  payments: [],
  activity: [],
  nextReceiptNumber: 1,
};

export const createInitialData = () => structuredClone(initialData);
