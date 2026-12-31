import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { IngredientCategory, ShoppingItem } from '../types';

export interface CloudBarData {
  pantryIds: string[];
  favoriteIds: string[];
}

export interface PartyMenuDoc {
  id: string;
  ownerId: string;
  hostName: string;
  title: string;
  note: string;
  drinkIds: string[];
  active: boolean;
}

export interface PartyMenuPickDoc {
  guestId: string;
  guestName: string;
  drinkIds: string[];
  note: string;
}

const VALID_CATEGORIES: IngredientCategory[] = ['destilados', 'frutas', 'mixers', 'despensa'];

export function generateGuestId(): string {
  const chars = 'abcdefghijkmnpqrstuvwxyz0123456789';
  let out = 'conv-';
  for (let i = 0; i < 16; i += 1) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

export function sanitizeId(raw: string): string {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
  return cleaned || `item-${Date.now()}`;
}

export function generateMenuId(): string {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  let out = 'festa-';
  for (let i = 0; i < 8; i += 1) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function toShoppingPayload(uid: string, item: ShoppingItem) {
  const category = VALID_CATEGORIES.includes(item.category) ? item.category : 'despensa';
  const payload: Record<string, unknown> = {
    ownerId: uid,
    name: clampString(item.name || 'Item', 120),
    category,
    quantity: Math.min(10000, Math.max(0.1, Number(item.quantity) || 1)),
    unit: clampString(item.unit || 'un.', 30),
    checked: Boolean(item.checked),
    sources: (item.sources || []).map((s) => clampString(s, 80)).filter(Boolean).slice(0, 10),
    updatedAt: serverTimestamp(),
  };
  if (item.ingredientId) {
    payload.ingredientId = sanitizeId(item.ingredientId).slice(0, 80);
  }
  return payload;
}

// ---------- User Bar Data (Pantry & Favorites) ----------
export async function loadUserBarData(uid: string): Promise<CloudBarData | null> {
  const path = `users/${uid}/data/bar`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'data', 'bar'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      pantryIds: Array.isArray(data.pantryIds) ? data.pantryIds.slice(0, 150) : [],
      favoriteIds: Array.isArray(data.favoriteIds) ? data.favoriteIds.slice(0, 250) : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserBarData(
  uid: string,
  pantryIds: string[],
  favoriteIds: string[]
): Promise<void> {
  const path = `users/${uid}/data/bar`;
  const cleanPantry = Array.from(new Set(pantryIds.map((id) => clampString(id, 80)))).slice(0, 150);
  const cleanFavs = Array.from(new Set(favoriteIds.map((id) => clampString(id, 80)))).slice(0, 250);
  try {
    await setDoc(doc(db, 'users', uid, 'data', 'bar'), {
      ownerId: uid,
      pantryIds: cleanPantry,
      favoriteIds: cleanFavs,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ---------- Shopping Items ----------
export function subscribeShoppingItems(
  uid: string,
  onData: (items: ShoppingItem[]) => void
): () => void {
  const path = `users/${uid}/shoppingItems`;
  const q = query(
    collection(db, 'users', uid, 'shoppingItems'),
    where('ownerId', '==', uid),
    limit(150)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ShoppingItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ingredientId: typeof data.ingredientId === 'string' && data.ingredientId ? data.ingredientId : undefined,
          name: typeof data.name === 'string' ? data.name : 'Item',
          category: VALID_CATEGORIES.includes(data.category) ? data.category : 'despensa',
          quantity: typeof data.quantity === 'number' ? data.quantity : 1,
          unit: typeof data.unit === 'string' ? data.unit : 'un.',
          checked: Boolean(data.checked),
          sources: Array.isArray(data.sources) ? data.sources : [],
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function upsertShoppingItem(uid: string, item: ShoppingItem): Promise<void> {
  const itemId = sanitizeId(item.id);
  const path = `users/${uid}/shoppingItems/${itemId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'shoppingItems', itemId), toShoppingPayload(uid, item));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteShoppingItem(uid: string, itemId: string): Promise<void> {
  const safeId = sanitizeId(itemId);
  const path = `users/${uid}/shoppingItems/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'shoppingItems', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function batchUpsertShoppingItems(uid: string, items: ShoppingItem[]): Promise<void> {
  if (items.length === 0) return;
  const path = `users/${uid}/shoppingItems`;
  try {
    const batch = writeBatch(db);
    for (const item of items.slice(0, 150)) {
      const itemId = sanitizeId(item.id);
      batch.set(doc(db, 'users', uid, 'shoppingItems', itemId), toShoppingPayload(uid, item));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function batchDeleteShoppingItems(uid: string, itemIds: string[]): Promise<void> {
  if (itemIds.length === 0) return;
  const path = `users/${uid}/shoppingItems`;
  try {
    const batch = writeBatch(db);
    for (const id of itemIds.slice(0, 150)) {
      const safeId = sanitizeId(id);
      batch.delete(doc(db, 'users', uid, 'shoppingItems', safeId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Shareable Party Menus ----------
export async function loadUserPartyMenus(uid: string): Promise<PartyMenuDoc[]> {
  const path = 'partyMenus';
  try {
    const q = query(
      collection(db, 'partyMenus'),
      where('ownerId', '==', uid),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: data.ownerId,
        hostName: data.hostName || 'Anfitrião',
        title: data.title || 'Cardápio da festa',
        note: data.note || '',
        drinkIds: Array.isArray(data.drinkIds) ? data.drinkIds : [],
        active: Boolean(data.active),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadPartyMenu(menuId: string): Promise<PartyMenuDoc | null> {
  const safeId = sanitizeId(menuId);
  const path = `partyMenus/${safeId}`;
  try {
    const snap = await getDoc(doc(db, 'partyMenus', safeId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      id: snap.id,
      ownerId: data.ownerId,
      hostName: data.hostName || 'Anfitrião',
      title: data.title || 'Cardápio da festa',
      note: data.note || '',
      drinkIds: Array.isArray(data.drinkIds) ? data.drinkIds : [],
      active: Boolean(data.active),
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : '';
    if (msg.includes('permission') || msg.includes('insufficient')) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createOrUpdatePartyMenu(params: {
  menuId?: string;
  ownerId: string;
  hostName: string;
  title: string;
  note: string;
  drinkIds: string[];
  active: boolean;
}): Promise<string> {
  const menuId = params.menuId ? sanitizeId(params.menuId) : generateMenuId();
  const path = `partyMenus/${menuId}`;
  const ref = doc(db, 'partyMenus', menuId);
  const cleanHost = clampString(params.hostName || 'Anfitrião', 60) || 'Anfitrião';
  const cleanTitle = clampString(params.title || 'Cardápio da festa', 80) || 'Cardápio da festa';
  const cleanNote = clampString(params.note || '', 240);
  const cleanDrinks = Array.from(new Set(params.drinkIds.map((id) => clampString(id, 80)))).slice(
    0,
    40
  );

  try {
    if (params.menuId) {
      await updateDoc(ref, {
        hostName: cleanHost,
        title: cleanTitle,
        note: cleanNote,
        drinkIds: cleanDrinks,
        active: params.active,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: params.ownerId,
        hostName: cleanHost,
        title: cleanTitle,
        note: cleanNote,
        drinkIds: cleanDrinks,
        active: params.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return menuId;
  } catch (error) {
    handleFirestoreError(
      error,
      params.menuId ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deletePartyMenu(menuId: string): Promise<void> {
  const safeId = sanitizeId(menuId);
  const path = `partyMenus/${safeId}`;
  try {
    await deleteDoc(doc(db, 'partyMenus', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribePartyMenuPicks(
  menuId: string,
  onData: (picks: PartyMenuPickDoc[]) => void,
  onPermissionError?: () => void
): () => void {
  const safeId = sanitizeId(menuId);
  const path = `partyMenus/${safeId}/picks`;
  const q = query(collection(db, 'partyMenus', safeId, 'picks'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const picks: PartyMenuPickDoc[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          guestId: d.id,
          guestName: typeof data.guestName === 'string' ? data.guestName : 'Convidado',
          drinkIds: Array.isArray(data.drinkIds) ? data.drinkIds : [],
          note: typeof data.note === 'string' ? data.note : '',
        };
      });
      onData(picks);
    },
    (error) => {
      if (onPermissionError) {
        onPermissionError();
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveGuestPick(params: {
  menuId: string;
  guestId: string;
  guestName: string;
  drinkIds: string[];
  note: string;
}): Promise<void> {
  const safeMenuId = sanitizeId(params.menuId);
  const safeGuestId = sanitizeId(params.guestId);
  const path = `partyMenus/${safeMenuId}/picks/${safeGuestId}`;
  const cleanName = clampString(params.guestName || 'Convidado', 60) || 'Convidado';
  const cleanDrinks = Array.from(new Set(params.drinkIds.map((id) => clampString(id, 80)))).slice(
    0,
    15
  );
  const cleanNote = clampString(params.note || '', 140);
  try {
    await setDoc(doc(db, 'partyMenus', safeMenuId, 'picks', safeGuestId), {
      guestId: safeGuestId,
      guestName: cleanName,
      drinkIds: cleanDrinks,
      note: cleanNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
