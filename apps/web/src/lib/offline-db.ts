import { openDB, DBSchema } from 'idb';

export interface PendingAction {
  id: string;
  householdId: string;
  type: 'ADD_ENTRY' | 'TOGGLE_ENTRY' | 'DELETE_ENTRY' | 'UPDATE_QTY';
  listId: string;
  entryId?: string;
  payload: any;
  clientUpdatedAt: string;
}

interface SmartGroceryDB extends DBSchema {
  groceryLists: {
    key: string;
    value: { householdId: string; lists: any[]; cachedAt: string };
  };
  inventory: {
    key: string;
    value: { householdId: string; items: any[]; cachedAt: string };
  };
  pendingActions: {
    key: string;
    value: PendingAction;
  };
}

async function getDb() {
  return openDB<SmartGroceryDB>('smart-grocery-offline', 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('groceryLists')) {
        db.createObjectStore('groceryLists', { keyPath: 'householdId' });
      }
      if (!db.objectStoreNames.contains('inventory')) {
        db.createObjectStore('inventory', { keyPath: 'householdId' });
      }
      if (!db.objectStoreNames.contains('pendingActions')) {
        db.createObjectStore('pendingActions', { keyPath: 'id' });
      }
    },
  });
}

export async function cacheGroceryLists(householdId: string, lists: any[]) {
  const db = await getDb();
  await db.put('groceryLists', { householdId, lists, cachedAt: new Date().toISOString() });
}

export async function getCachedGroceryLists(householdId: string) {
  const db = await getDb();
  return db.get('groceryLists', householdId);
}

export async function cacheInventory(householdId: string, items: any[]) {
  const db = await getDb();
  await db.put('inventory', { householdId, items, cachedAt: new Date().toISOString() });
}

export async function getCachedInventory(householdId: string) {
  const db = await getDb();
  return db.get('inventory', householdId);
}

export async function queuePendingAction(action: Omit<PendingAction, 'id' | 'clientUpdatedAt'>) {
  const db = await getDb();
  const fullAction: PendingAction = {
    ...action,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    clientUpdatedAt: new Date().toISOString(),
  };
  await db.put('pendingActions', fullAction);
  return fullAction;
}

export async function getPendingActions(householdId?: string) {
  const db = await getDb();
  const all = await db.getAll('pendingActions');
  return householdId ? all.filter((a) => a.householdId === householdId) : all;
}

export async function removePendingAction(id: string) {
  const db = await getDb();
  await db.delete('pendingActions', id);
}
