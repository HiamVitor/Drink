/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { AccountModal } from './components/AccountModal';
import { FavoritesTab } from './components/FavoritesTab';
import { GuestOrderView } from './components/GuestOrderView';
import { GuestPartyMenuView } from './components/GuestPartyMenuView';
import { GuideTab } from './components/GuideTab';
import { Header } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DrinkOrder, OrdersTab } from './components/OrdersTab';
import { PantryTab } from './components/PantryTab';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RecipeModal } from './components/RecipeModal';
import { RecipesTab } from './components/RecipesTab';
import { ShoppingListTab } from './components/ShoppingListTab';
import { WelcomeGate } from './components/WelcomeGate';
import { getDrinkSoldOutReason } from './data/drinkDietary';
import { DRINKS } from './data/drinks';
import { INGREDIENT_MAP } from './data/ingredients';
import { auth, googleProvider, testConnection } from './firebase';
import {
  batchDeleteShoppingItems,
  batchUpsertShoppingItems,
  deleteShoppingItem,
  loadUserBarData,
  sanitizeId,
  saveUserBarData,
  subscribeShoppingItems,
  upsertShoppingItem,
} from './services/cloudSync';
import {
  AvailabilityState,
  DrinkRecipe,
  IngredientCategory,
  ShoppingItem,
  SoldOutMode,
  TabId,
} from './types';

const STORAGE_KEYS = {
  pantry: 'copa-gelo:pantry',
  shopping: 'copa-gelo:shopping',
  favorites: 'copa-gelo:favorites',
  partyMode: 'copa-gelo:party-mode',
  guestName: 'carias:guest-name',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getInitialMenuId(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('menu')?.trim();
    return id ? id : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('receitas');
  const [selectedDrink, setSelectedDrink] = useState<DrinkRecipe | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(() => getInitialMenuId());

  const [pantryList, setPantryList] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.pantry, ['gelo', 'limao-tahiti', 'acucar', 'agua-gas'])
  );
  const [shoppingList, setShoppingList] = useState<ShoppingItem[]>(() =>
    readStorage<ShoppingItem[]>(STORAGE_KEYS.shopping, [])
  );
  const [favoriteList, setFavoriteList] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.favorites, ['negroni', 'hibisco-spritz'])
  );
  const [isPartyMode, setIsPartyMode] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.partyMode, false)
  );

  // Firebase Auth state (optional host sync)
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);

  // Visitor name (stored locally only for non-admin guests)
  const [visitorName, setVisitorName] = useState<string | null>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEYS.guestName)?.trim() || '';
      if (!saved) return null;
      const norm = saved
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ');
      return norm === 'hiam vitor' ? null : saved;
    } catch {
      return null;
    }
  });

  // Admin state (Hiam Vitor) — token held strictly in memory
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminName, setAdminName] = useState('Hiam Vitor');
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [adminServerOnline, setAdminServerOnline] = useState<boolean | null>(null);
  const [adminBusy, setAdminBusy] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const isAdmin = Boolean(adminToken);

  // Live orders & notification state (admin only)
  const [orders, setOrders] = useState<DrinkOrder[]>([]);
  const [browserNotifState, setBrowserNotifState] = useState<
    NotificationPermission | 'unsupported'
  >(() => (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'));

  // Real-time menu availability (sold-out drinks & depleted ingredients)
  const [availability, setAvailability] = useState<AvailabilityState>({
    soldOutDrinkIds: [],
    soldOutIngredientIds: [],
    soldOutMode: 'sinalizar',
    updatedAt: '',
  });

  // Cloud hydration guards (prevent overwriting cloud with stale local state on first sign-in)
  const cloudHydratedUidRef = useRef<string | null>(null);
  const skipNextBarSaveRef = useRef(false);
  const barSaveTimerRef = useRef<number | null>(null);
  const shoppingInitialSnapshotUidRef = useRef<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    testConnection();
    fetch('/api/admin/status')
      .then(async (res) => {
        if (!res.ok) return null;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return null;
        return res.json();
      })
      .then((data) => {
        if (!data || typeof data.configured !== 'boolean') {
          setAdminServerOnline(false);
          return;
        }
        setAdminServerOnline(true);
        if (typeof data.adminName === 'string') setAdminName(data.adminName);
        setAdminConfigured(data.configured);
      })
      .catch(() => {
        // Offline / static host mode (e.g. GitHub Pages): keep app functional
        setAdminServerOnline(false);
      });
    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    const onPopState = () => setActiveMenuId(getInitialMenuId());
    window.addEventListener('popstate', onPopState);

    // Fetch & subscribe to live sold-out availability updates (public for all guests + admin)
    fetch('/api/menu/availability')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.soldOutDrinkIds)) {
          setAvailability(data as AvailabilityState);
        }
      })
      .catch(() => {});

    let es: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      try {
        es = new EventSource('/api/menu/availability/stream');
        es.addEventListener('availability', (evt) => {
          try {
            const parsed = JSON.parse((evt as MessageEvent).data) as AvailabilityState;
            if (parsed && Array.isArray(parsed.soldOutDrinkIds)) {
              setAvailability(parsed);
            }
          } catch {
            // ignore malformed SSE
          }
        });
        es.onerror = () => {
          // Stop retry loop on static hosts (e.g. GitHub Pages) where /api/* does not exist
          es?.close();
          es = null;
        };
      } catch {
        es = null;
      }
    }

    return () => {
      unsubAuth();
      window.removeEventListener('popstate', onPopState);
      if (es) es.close();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (barSaveTimerRef.current) window.clearTimeout(barSaveTimerRef.current);
    };
  }, []);

  // Live orders & SSE notifications when administrator (Hiam Vitor) is unlocked
  useEffect(() => {
    if (!adminToken) {
      setOrders([]);
      return;
    }

    let cancelled = false;
    const abortCtrl = new AbortController();

    const playChime = () => {
      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.36);
      } catch {
        // Ignore audio autoplay blocks
      }
    };

    const announceNewOrder = (order: DrinkOrder) => {
      playChime();
      const summary = `${order.guestName} pediu: ${order.drinkNames.join(', ')}`;
      notify(`Novo pedido · ${summary}`);
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('Novo pedido — Drinks', {
            body: summary,
            icon: './pwa-192x192.png',
          });
        } catch {
          // Ignore notification errors in restricted iframes
        }
      }
    };

    const fetchOrders = () => {
      fetch('/api/admin/orders', {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!cancelled && data && Array.isArray(data.orders)) {
            setOrders(data.orders);
          }
        })
        .catch(() => {});
    };

    fetchOrders();

    // Authenticated SSE stream via fetch (keeps Bearer token out of URLs)
    const connectStream = async () => {
      try {
        const res = await fetch('/api/admin/orders/stream', {
          headers: { Authorization: `Bearer ${adminToken}` },
          signal: abortCtrl.signal,
        });
        if (!res.ok || !res.body) return;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!cancelled) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const chunks = buffer.split('\n\n');
          buffer = chunks.pop() || '';
          for (const chunk of chunks) {
            const eventLine = chunk.split('\n').find((l) => l.startsWith('event: '));
            const dataLine = chunk.split('\n').find((l) => l.startsWith('data: '));
            if (!eventLine || !dataLine) continue;
            const eventName = eventLine.slice(7).trim();
            try {
              const payload = JSON.parse(dataLine.slice(6));
              if (eventName === 'new-order' && payload?.id) {
                setOrders((prev) => {
                  if (prev.some((o) => o.id === payload.id)) return prev;
                  return [payload as DrinkOrder, ...prev];
                });
                announceNewOrder(payload as DrinkOrder);
              } else if (eventName === 'update-order' && payload?.id) {
                setOrders((prev) =>
                  prev.map((o) => (o.id === payload.id ? (payload as DrinkOrder) : o))
                );
              } else if (eventName === 'delete-order' && payload?.id) {
                setOrders((prev) => prev.filter((o) => o.id !== payload.id));
              } else if (eventName === 'orders-sync' && Array.isArray(payload?.orders)) {
                setOrders(payload.orders as DrinkOrder[]);
              }
            } catch {
              // Ignore malformed SSE chunk
            }
          }
        }
      } catch {
        // Stream aborted or dropped; polling fallback remains active
      }
    };

    connectStream();
    const pollTimer = window.setInterval(fetchOrders, 10000);

    return () => {
      cancelled = true;
      abortCtrl.abort();
      window.clearInterval(pollTimer);
    };
  }, [adminToken, notify]);

  // Hydrate pantry & favorites + subscribe to live shopping items when verified user signs in
  const verifiedUid = user && user.emailVerified ? user.uid : null;
  const pantryRef = useRef(pantryList);
  const favoritesRef = useRef(favoriteList);
  const shoppingRef = useRef(shoppingList);
  pantryRef.current = pantryList;
  favoritesRef.current = favoriteList;
  shoppingRef.current = shoppingList;

  useEffect(() => {
    if (!authReady || !verifiedUid) {
      cloudHydratedUidRef.current = null;
      shoppingInitialSnapshotUidRef.current = null;
      return;
    }

    let cancelled = false;
    loadUserBarData(verifiedUid)
      .then((cloud) => {
        if (cancelled) return;
        if (cloud) {
          skipNextBarSaveRef.current = true;
          setPantryList(cloud.pantryIds);
          setFavoriteList(cloud.favoriteIds);
          cloudHydratedUidRef.current = verifiedUid;
        } else {
          cloudHydratedUidRef.current = verifiedUid;
          saveUserBarData(verifiedUid, pantryRef.current, favoritesRef.current).catch(() => {
            // Will retry on next local edit
          });
        }
      })
      .catch(() => {
        cloudHydratedUidRef.current = null;
      });

    const unsubShopping = subscribeShoppingItems(verifiedUid, (cloudItems) => {
      if (cancelled) return;
      if (shoppingInitialSnapshotUidRef.current !== verifiedUid) {
        shoppingInitialSnapshotUidRef.current = verifiedUid;
        if (cloudItems.length === 0 && shoppingRef.current.length > 0) {
          batchUpsertShoppingItems(verifiedUid, shoppingRef.current).catch(() => {
            // Offline queue will handle retry
          });
          return;
        }
      }
      setShoppingList(cloudItems);
    });

    return () => {
      cancelled = true;
      unsubShopping();
    };
  }, [authReady, verifiedUid]);

  // Debounced cloud sync for pantry & favorites
  useEffect(() => {
    if (!verifiedUid || cloudHydratedUidRef.current !== verifiedUid) return;
    if (skipNextBarSaveRef.current) {
      skipNextBarSaveRef.current = false;
      return;
    }
    if (barSaveTimerRef.current) window.clearTimeout(barSaveTimerRef.current);
    barSaveTimerRef.current = window.setTimeout(() => {
      saveUserBarData(verifiedUid, pantryList, favoriteList).catch(() => {
        // Offline cache will hold local changes
      });
    }, 1000);
  }, [verifiedUid, pantryList, favoriteList]);

  // Sync Tailwind dark class on <html> and theme-color meta tag
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isPartyMode);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isPartyMode ? '#0B0B0E' : '#9B111E');
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.partyMode, JSON.stringify(isPartyMode));
    } catch {
      // ignore storage errors
    }
  }, [isPartyMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.pantry, JSON.stringify(pantryList));
    } catch {
      // ignore
    }
  }, [pantryList]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.shopping, JSON.stringify(shoppingList));
    } catch {
      // ignore
    }
  }, [shoppingList]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteList));
    } catch {
      // ignore
    }
  }, [favoriteList]);

  const handleSignIn = useCallback(async (): Promise<User | null> => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setAccountOpen(false);
      notify(`Conectado como ${cred.user.displayName?.split(' ')[0] || 'Google'}.`);
      return cred.user;
    } catch {
      setAuthError('Não foi possível entrar agora. Tente novamente.');
      return null;
    } finally {
      setAuthBusy(false);
    }
  }, [notify]);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
      setAccountOpen(false);
      notify('Você saiu da conta Google. Seus dados continuam salvos neste aparelho.');
    } catch {
      setAuthError('Erro ao sair da conta.');
    } finally {
      setAuthBusy(false);
    }
  }, [notify]);

  const handleEnterGuest = useCallback(
    (name: string) => {
      setVisitorName(name);
      try {
        window.localStorage.setItem(STORAGE_KEYS.guestName, name);
      } catch {
        // ignore storage errors
      }
      notify(`Bem-vindo, ${name}!`);
    },
    [notify]
  );

  const handleSwitchName = useCallback(async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
      setAdminToken(null);
    }
    setVisitorName(null);
    setAdminError(null);
    setAccountOpen(false);
    try {
      window.localStorage.removeItem(STORAGE_KEYS.guestName);
    } catch {
      // ignore
    }
  }, [adminToken]);

  const handleAdminSubmit = useCallback(
    async (passcode: string, isSetup: boolean): Promise<boolean> => {
      setAdminBusy(true);
      setAdminError(null);
      try {
        const endpoint = isSetup ? '/api/admin/setup' : '/api/admin/login';
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ passcode }),
        });
        const contentType = res.headers.get('content-type') || '';
        const data = contentType.includes('application/json')
          ? await res.json().catch(() => ({}))
          : {};
        if (!res.ok) {
          if (res.status === 404 || !contentType.includes('application/json')) {
            setAdminServerOnline(false);
            setAdminError(
              'O login de administrador precisa do servidor ativo e não funciona no GitHub Pages.'
            );
          } else {
            setAdminError(
              typeof data.error === 'string' ? data.error : 'Não foi possível validar a senha.'
            );
          }
          return false;
        }
        setAdminConfigured(true);
        if (typeof data.adminName === 'string') setAdminName(data.adminName);
        if (typeof data.token === 'string') setAdminToken(data.token);
        notify(`Acesso liberado: ${data.adminName || 'Hiam Vitor'} (Administrador).`);
        return true;
      } catch {
        setAdminError('Sem conexão com o servidor para verificar a senha.');
        return false;
      } finally {
        setAdminBusy(false);
      }
    },
    [notify]
  );

  const handleAdminLogout = useCallback(async () => {
    setAdminBusy(true);
    try {
      if (adminToken) {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        }).catch(() => {});
      }
      setAdminToken(null);
      setAdminError(null);
      setOrders([]);
      setActiveTab('receitas');
      notify('Acesso de administrador bloqueado.');
    } finally {
      setAdminBusy(false);
    }
  }, [adminToken, notify]);

  const handleRequestBrowserNotif = useCallback(async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const result = await Notification.requestPermission();
      setBrowserNotifState(result);
      if (result === 'granted') {
        notify('Alertas no aparelho ativados para novos pedidos.');
      }
    } catch {
      // ignore
    }
  }, [notify]);

  const handleMarkAllOrdersRead = useCallback(async () => {
    if (!adminToken) return;
    setOrders((prev) => prev.map((o) => ({ ...o, read: true })));
    await fetch('/api/admin/orders/mark-all-read', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    }).catch(() => {});
  }, [adminToken]);

  const handleToggleOrderStatus = useCallback(
    async (order: DrinkOrder) => {
      if (!adminToken) return;
      const nextStatus = order.status === 'pronto' ? 'pendente' : 'pronto';
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus, read: true } : o))
      );
      await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      }).catch(() => {});
    },
    [adminToken]
  );

  const handleDeleteOrder = useCallback(
    async (orderId: string) => {
      if (!adminToken) return;
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
      await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    },
    [adminToken]
  );

  const handleClearDoneOrders = useCallback(async () => {
    if (!adminToken) return;
    setOrders((prev) => prev.filter((o) => o.status !== 'pronto'));
    await fetch('/api/admin/orders', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    }).catch(() => {});
    notify('Pedidos concluídos removidos.');
  }, [adminToken, notify]);

  const patchAvailability = useCallback(
    async (patch: Partial<Pick<AvailabilityState, 'soldOutDrinkIds' | 'soldOutIngredientIds' | 'soldOutMode'>>) => {
      if (!adminToken) return;
      setAvailability((prev) => ({
        ...prev,
        ...patch,
        updatedAt: new Date().toISOString(),
      }));
      try {
        const res = await fetch('/api/admin/availability', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(patch),
        });
        if (res.ok) {
          const data = (await res.json()) as AvailabilityState;
          if (Array.isArray(data.soldOutDrinkIds)) setAvailability(data);
        }
      } catch {
        notify('Sem conexão para atualizar a disponibilidade agora.');
      }
    },
    [adminToken, notify]
  );

  const handleToggleSoldOutDrink = useCallback(
    (drinkId: string) => {
      const exists = availability.soldOutDrinkIds.includes(drinkId);
      const next = exists
        ? availability.soldOutDrinkIds.filter((id) => id !== drinkId)
        : [...availability.soldOutDrinkIds, drinkId];
      const drinkName = DRINKS.find((d) => d.id === drinkId)?.name || 'Bebida';
      notify(exists ? `${drinkName} reativada no cardápio.` : `${drinkName} marcada como esgotada.`);
      void patchAvailability({ soldOutDrinkIds: next });
    },
    [availability.soldOutDrinkIds, patchAvailability, notify]
  );

  const handleToggleSoldOutIngredient = useCallback(
    (ingredientId: string) => {
      const exists = availability.soldOutIngredientIds.includes(ingredientId);
      const next = exists
        ? availability.soldOutIngredientIds.filter((id) => id !== ingredientId)
        : [...availability.soldOutIngredientIds, ingredientId];
      const ingName = INGREDIENT_MAP[ingredientId]?.name || 'Ingrediente';
      notify(
        exists
          ? `${ingName} disponível novamente.`
          : `${ingName} marcado em falta — drinks afetados bloqueados.`
      );
      void patchAvailability({ soldOutIngredientIds: next });
    },
    [availability.soldOutIngredientIds, patchAvailability, notify]
  );

  const handleSetSoldOutMode = useCallback(
    (mode: SoldOutMode) => {
      notify(
        mode === 'esconder'
          ? 'Drinks esgotados serão escondidos dos convidados.'
          : 'Drinks esgotados aparecerão sinalizados.'
      );
      void patchAvailability({ soldOutMode: mode });
    },
    [patchAvailability, notify]
  );

  const handleClearSoldOut = useCallback(() => {
    notify('Todas as bebidas foram reativadas no cardápio.');
    void patchAvailability({ soldOutDrinkIds: [], soldOutIngredientIds: [] });
  }, [patchAvailability, notify]);

  const unreadOrdersCount = useMemo(
    () => orders.filter((o) => !o.read).length,
    [orders]
  );

  const pantryIds = useMemo(() => new Set(pantryList), [pantryList]);
  const favoriteIds = useMemo(() => new Set(favoriteList), [favoriteList]);
  const favoriteDrinks = useMemo(
    () => DRINKS.filter((d) => favoriteIds.has(d.id)),
    [favoriteIds]
  );
  const pendingShoppingCount = useMemo(
    () => shoppingList.filter((i) => !i.checked).length,
    [shoppingList]
  );

  const handleToggleIngredient = useCallback((id: string) => {
    setPantryList((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleApplyPreset = useCallback(
    (ids: string[]) => {
      setPantryList(ids);
      notify(`${ids.length} ingredientes marcados em casa.`);
    },
    [notify]
  );

  const handleClearPantry = useCallback(() => {
    setPantryList([]);
    notify('Seleção de ingredientes limpa.');
  }, [notify]);

  const handleToggleFavorite = useCallback(
    (drinkId: string) => {
      setFavoriteList((prev) => {
        const exists = prev.includes(drinkId);
        notify(exists ? 'Removido dos favoritos.' : 'Salvo nos favoritos da festa.');
        return exists ? prev.filter((id) => id !== drinkId) : [...prev, drinkId];
      });
    },
    [notify]
  );

  const addIngredientsFromDrinks = useCallback(
    (drinksToAdd: DrinkRecipe[], servings = 1, onlyMissing = true) => {
      let addedCount = 0;
      const changedItems: ShoppingItem[] = [];
      const next = [...shoppingRef.current];

      for (const drink of drinksToAdd) {
        for (const ing of drink.ingredients) {
          if (ing.optional) continue;
          if (onlyMissing && pantryIds.size > 0 && pantryIds.has(ing.ingredientId)) continue;

          const master = INGREDIENT_MAP[ing.ingredientId];
          if (!master) continue;

          const existingIdx = next.findIndex((s) => s.ingredientId === ing.ingredientId);
          const scaledAmount = Math.round(ing.amount * servings * 10) / 10;

          if (existingIdx >= 0) {
            const existing = next[existingIdx];
            const sources = existing.sources.includes(drink.name)
              ? existing.sources
              : [...existing.sources, drink.name];
            const updated: ShoppingItem = {
              ...existing,
              quantity:
                existing.unit === ing.unit ? existing.quantity + scaledAmount : existing.quantity,
              checked: false,
              sources,
            };
            next[existingIdx] = updated;
            changedItems.push(updated);
          } else {
            const created: ShoppingItem = {
              id: sanitizeId(`ing-${ing.ingredientId}`),
              ingredientId: ing.ingredientId,
              name: master.name,
              category: master.category,
              quantity: scaledAmount,
              unit: ing.unit,
              checked: false,
              sources: [drink.name],
            };
            next.push(created);
            changedItems.push(created);
            addedCount += 1;
          }
        }
      }

      setShoppingList(next);

      if (verifiedUid && changedItems.length > 0) {
        const deduped = Array.from(new Map(changedItems.map((i) => [i.id, i])).values());
        batchUpsertShoppingItems(verifiedUid, deduped).catch(() => {});
      }

      if (drinksToAdd.length === 1) {
        notify(
          addedCount > 0
            ? `${addedCount} ingrediente${addedCount === 1 ? '' : 's'} de ${drinksToAdd[0].name} na lista.`
            : `Itens de ${drinksToAdd[0].name} atualizados na lista.`
        );
      } else {
        notify('Ingredientes do menu adicionados à lista de compras.');
      }
    },
    [pantryIds, notify, verifiedUid]
  );

  const handleAddMissingToShopping = useCallback(
    (drink: DrinkRecipe, servings = 1) => {
      const hasAll =
        pantryIds.size > 0 &&
        drink.ingredients
          .filter((i) => !i.optional)
          .every((i) => pantryIds.has(i.ingredientId));
      addIngredientsFromDrinks([drink], servings, !hasAll);
    },
    [addIngredientsFromDrinks, pantryIds]
  );

  const handleToggleShoppingItem = useCallback(
    (id: string) => {
      const target = shoppingRef.current.find((item) => item.id === id);
      if (!target) return;
      const updated: ShoppingItem = { ...target, checked: !target.checked };
      setShoppingList((prev) => prev.map((item) => (item.id === id ? updated : item)));
      if (verifiedUid) {
        upsertShoppingItem(verifiedUid, updated).catch(() => {});
      }
    },
    [verifiedUid]
  );

  const handleUpdateShoppingQuantity = useCallback(
    (id: string, delta: number) => {
      const target = shoppingRef.current.find((item) => item.id === id);
      if (!target) return;
      const step = target.unit === 'ml' ? 50 : target.unit === 'cubos' ? 2 : 1;
      const nextQty = Math.max(step, Math.round((target.quantity + delta * step) * 10) / 10);
      const updated: ShoppingItem = { ...target, quantity: nextQty };
      setShoppingList((prev) => prev.map((item) => (item.id === id ? updated : item)));
      if (verifiedUid) {
        upsertShoppingItem(verifiedUid, updated).catch(() => {});
      }
    },
    [verifiedUid]
  );

  const handleRemoveShoppingItem = useCallback(
    (id: string) => {
      setShoppingList((prev) => prev.filter((item) => item.id !== id));
      if (verifiedUid) {
        deleteShoppingItem(verifiedUid, id).catch(() => {});
      }
    },
    [verifiedUid]
  );

  const handleAddCustomShoppingItem = useCallback(
    (name: string, category: IngredientCategory, quantity: number, unit: string) => {
      const created: ShoppingItem = {
        id: sanitizeId(`custom-${Date.now()}`),
        name,
        category,
        quantity,
        unit,
        checked: false,
        sources: [],
      };
      setShoppingList((prev) => [...prev, created]);
      if (verifiedUid) {
        upsertShoppingItem(verifiedUid, created).catch(() => {});
      }
      notify(`${name} adicionado à lista.`);
    },
    [notify, verifiedUid]
  );

  const handleAddBrandToShopping = useCallback(
    (label: string, category: IngredientCategory, unit: string) => {
      const current = shoppingRef.current;
      const idx = current.findIndex((i) => i.name.toLowerCase() === label.toLowerCase());
      let syncedItem: ShoppingItem;
      if (idx >= 0) {
        syncedItem = { ...current[idx], quantity: current[idx].quantity + 1, checked: false };
        setShoppingList(current.map((item, i) => (i === idx ? syncedItem : item)));
      } else {
        syncedItem = {
          id: sanitizeId(`brand-${label.toLowerCase()}-${Date.now()}`),
          name: label,
          category,
          quantity: 1,
          unit,
          checked: false,
          sources: ['Marca sugerida'],
        };
        setShoppingList([...current, syncedItem]);
      }
      if (verifiedUid) {
        upsertShoppingItem(verifiedUid, syncedItem).catch(() => {});
      }
      notify(`${label} adicionado à lista de compras.`);
    },
    [notify, verifiedUid]
  );

  const handleClearChecked = useCallback(() => {
    const idsToDelete = shoppingRef.current.filter((i) => i.checked).map((i) => i.id);
    setShoppingList((prev) => prev.filter((i) => !i.checked));
    if (verifiedUid && idsToDelete.length > 0) {
      batchDeleteShoppingItems(verifiedUid, idsToDelete).catch(() => {});
    }
    notify('Itens marcados removidos da lista.');
  }, [notify, verifiedUid]);

  const handleMoveCheckedToPantry = useCallback(() => {
    const checkedItems = shoppingList.filter((i) => i.checked);
    const movedIds = checkedItems.filter((i) => i.ingredientId).map((i) => i.ingredientId!);
    if (movedIds.length === 0) return;

    setPantryList((prev) => Array.from(new Set([...prev, ...movedIds])));
    setShoppingList((prev) => prev.filter((i) => !i.checked));
    if (verifiedUid) {
      batchDeleteShoppingItems(
        verifiedUid,
        checkedItems.map((i) => i.id)
      ).catch(() => {});
    }
    notify(
      `${movedIds.length} item${movedIds.length === 1 ? '' : 'ns'} movido${movedIds.length === 1 ? '' : 's'} para Na minha casa.`
    );
  }, [shoppingList, notify, verifiedUid]);

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenMenuPreview = (menuId: string) => {
    const url = `${window.location.pathname}?menu=${encodeURIComponent(menuId)}`;
    window.history.pushState({}, '', url);
    setActiveMenuId(menuId);
    window.scrollTo({ top: 0 });
  };

  const handleBackFromMenu = () => {
    window.history.pushState({}, '', window.location.pathname);
    setActiveMenuId(null);
    window.scrollTo({ top: 0 });
  };

  if (activeMenuId) {
    return (
      <>
        <GuestPartyMenuView
          menuId={activeMenuId}
          user={user}
          availability={availability}
          onBackToApp={handleBackFromMenu}
          onNotify={notify}
        />

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 text-xs font-semibold rounded-md shadow-lg bg-[#161513] dark:bg-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E] whitespace-nowrap max-w-[92vw] truncate"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  if (!visitorName && !isAdmin) {
    return (
      <>
        <WelcomeGate
          adminName={adminName}
          adminConfigured={adminConfigured}
          adminServerOffline={adminServerOnline === false}
          adminBusy={adminBusy}
          adminError={adminError}
          isPartyMode={isPartyMode}
          onTogglePartyMode={() => setIsPartyMode((m) => !m)}
          onEnterGuest={handleEnterGuest}
          onEnterAdmin={handleAdminSubmit}
          onClearAdminError={() => setAdminError(null)}
        />

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 text-xs font-semibold rounded-md shadow-lg bg-[#161513] dark:bg-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E] whitespace-nowrap max-w-[92vw] truncate"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  // Regular user (not admin): ONLY sees the drink selection screen + send to administrator
  if (visitorName && !isAdmin) {
    return (
      <>
        <GuestOrderView
          guestName={visitorName}
          drinks={DRINKS}
          availability={availability}
          isPartyMode={isPartyMode}
          onTogglePartyMode={() => setIsPartyMode((m) => !m)}
          onSwitchName={handleSwitchName}
          onNotify={notify}
        />

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 text-xs font-semibold rounded-md shadow-lg bg-[#161513] dark:bg-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E] whitespace-nowrap max-w-[92vw] truncate"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F2] dark:bg-[#0B0B0E] text-[#161513] dark:text-[#F4F1EA] transition-colors duration-200">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        shoppingCount={pendingShoppingCount}
        favoritesCount={favoriteList.length}
        pantryCount={pantryList.length}
        unreadOrdersCount={unreadOrdersCount}
        isPartyMode={isPartyMode}
        onTogglePartyMode={() => setIsPartyMode((m) => !m)}
        userPhotoURL={user?.photoURL || null}
        userName={visitorName || user?.displayName || user?.email || null}
        isAdmin={isAdmin}
        onOpenAccount={() => {
          setAuthError(null);
          setAdminError(null);
          setAccountOpen(true);
        }}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 md:pb-16">
        {activeTab === 'receitas' && (
          <RecipesTab
            drinks={DRINKS}
            pantryIds={pantryIds}
            favoriteIds={favoriteIds}
            availability={availability}
            isAdmin={isAdmin}
            onToggleSoldOutDrink={handleToggleSoldOutDrink}
            onOpenDrink={setSelectedDrink}
            onToggleFavorite={handleToggleFavorite}
            onAddMissingToShopping={handleAddMissingToShopping}
            onAddBrandToShopping={handleAddBrandToShopping}
            onGoToPantry={() => handleSelectTab('casa')}
            onNotify={notify}
          />
        )}

        {activeTab === 'casa' && (
          <PantryTab
            drinks={DRINKS}
            pantryIds={pantryIds}
            onToggleIngredient={handleToggleIngredient}
            onApplyPreset={handleApplyPreset}
            onClearPantry={handleClearPantry}
            onOpenDrink={setSelectedDrink}
            onAddMissingToShopping={handleAddMissingToShopping}
          />
        )}

        {activeTab === 'lista' && (
          <ShoppingListTab
            items={shoppingList}
            onToggleItem={handleToggleShoppingItem}
            onUpdateQuantity={handleUpdateShoppingQuantity}
            onRemoveItem={handleRemoveShoppingItem}
            onAddCustomItem={handleAddCustomShoppingItem}
            onClearChecked={handleClearChecked}
            onMoveCheckedToPantry={handleMoveCheckedToPantry}
            onGoToRecipes={() => handleSelectTab('receitas')}
            onNotify={notify}
          />
        )}

        {activeTab === 'favoritos' && (
          <FavoritesTab
            favorites={favoriteDrinks}
            user={user}
            isAdmin={isAdmin}
            onOpenDrink={setSelectedDrink}
            onToggleFavorite={handleToggleFavorite}
            onAddMenuToShopping={(drinks) => addIngredientsFromDrinks(drinks, 2, true)}
            onGoToRecipes={() => handleSelectTab('receitas')}
            onRequestSignIn={() => {
              setAuthError(null);
              setAdminError(null);
              setAccountOpen(true);
            }}
            onOpenMenuPreview={handleOpenMenuPreview}
            onNotify={notify}
          />
        )}

        {activeTab === 'guia' && <GuideTab />}

        {activeTab === 'pedidos' && (
          <OrdersTab
            orders={orders}
            drinks={DRINKS}
            availability={availability}
            browserNotifState={browserNotifState}
            onRequestBrowserNotif={handleRequestBrowserNotif}
            onMarkAllRead={handleMarkAllOrdersRead}
            onToggleStatus={handleToggleOrderStatus}
            onDeleteOrder={handleDeleteOrder}
            onClearDone={handleClearDoneOrders}
            onOpenDrink={setSelectedDrink}
            onAddOrderToShopping={(list) => addIngredientsFromDrinks(list, 1, true)}
            onToggleSoldOutDrink={handleToggleSoldOutDrink}
            onToggleSoldOutIngredient={handleToggleSoldOutIngredient}
            onSetSoldOutMode={handleSetSoldOutMode}
            onClearSoldOut={handleClearSoldOut}
          />
        )}
      </main>

      <footer className="border-t border-[#E3E1DA] dark:border-[#22222C] pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6E6A62] dark:text-[#96928A]">
          <p className="font-display text-sm font-medium text-[#161513] dark:text-[#F4F1EA]">
            Drinks
          </p>
          <p>Beba com moderação. Se beber, não dirija.</p>
          <PWAInstallButton onNotify={notify} />
        </div>
      </footer>

      <RecipeModal
        drink={selectedDrink}
        pantryIds={pantryIds}
        isFavorite={selectedDrink ? favoriteIds.has(selectedDrink.id) : false}
        isAdmin={isAdmin}
        isSoldOut={selectedDrink ? getDrinkSoldOutReason(selectedDrink, availability).soldOut : false}
        soldOutReason={selectedDrink ? getDrinkSoldOutReason(selectedDrink, availability).reason : null}
        onToggleSoldOutDrink={handleToggleSoldOutDrink}
        onClose={() => setSelectedDrink(null)}
        onToggleFavorite={handleToggleFavorite}
        onAddMissingToShopping={handleAddMissingToShopping}
        onAddBrandToShopping={handleAddBrandToShopping}
        onOpenDrink={setSelectedDrink}
      />

      <AccountModal
        open={accountOpen}
        user={user}
        authBusy={authBusy}
        authError={authError}
        isAdmin={isAdmin}
        adminName={adminName}
        adminConfigured={adminConfigured}
        adminBusy={adminBusy}
        adminError={adminError}
        visitorName={visitorName}
        onClose={() => setAccountOpen(false)}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onAdminSubmit={handleAdminSubmit}
        onAdminLogout={handleAdminLogout}
        onSwitchName={handleSwitchName}
      />

      <OfflineIndicator />

      {/* Lightweight toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 text-xs font-semibold rounded-md shadow-lg bg-[#161513] dark:bg-[#F2C138] text-[#F6F5F2] dark:text-[#0B0B0E] whitespace-nowrap max-w-[92vw] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
