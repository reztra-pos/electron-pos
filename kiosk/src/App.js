// Reztra Kiosk — self-service ordering. No payment: the order gets a code, the counter invoices it.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StatusBar, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, UiProvider, Splash } from './ui';
import { getDevice, loadMenu, submitOrder, resetDevice, setHandlers, newKey } from './lib/api';
import { applyCatalog, C } from './lib/catalog';
import { useCart } from './lib/order';
import { setLang, applyRTL } from './lib/i18n';
import { IDLE_RESET_MS } from './lib/config';

import Activate from './screens/Activate';
import Welcome from './screens/Welcome';
import Menu from './screens/Menu';
import ItemSheet from './screens/ItemSheet';
import Cart from './screens/Cart';
import Checkout from './screens/Checkout';
import OrderCode from './screens/OrderCode';

export default function App() {
    return (
        <SafeAreaProvider>
            <ThemeProvider initialMode="light">
                <UiProvider><Root /></UiProvider>
            </ThemeProvider>
        </SafeAreaProvider>
    );
}

function Root() {
    const [screen, setScreen] = useState('loading');   // loading|activate|welcome|menu|cart|checkout|code
    const [notice, setNotice] = useState('');
    const [menuErr, setMenuErr] = useState('');
    const [sheetItem, setSheetItem] = useState(null);
    const [busy, setBusy] = useState(false);
    const [code, setCode] = useState('');
    const [codeMeta, setCodeMeta] = useState({});
    const cart = useCart();
    const cartRef = useRef(cart); cartRef.current = cart;
    const idle = useRef(null);

    // device revoked by the web app -> back to activation
    useEffect(() => { setHandlers({ revoked: (m) => { setNotice(m || 'This kiosk was disabled.'); resetDevice(); setScreen('activate'); } }); }, []);

    const openMenu = useCallback(async () => {
        setMenuErr('');
        try { const boot = await loadMenu(); applyCatalog(boot, boot.customers || []); }
        catch (e) { setMenuErr(e.message); }
    }, []);

    // first load: activated? then prefetch the menu
    useEffect(() => {
        (async () => {
            const d = await getDevice();
            if (!d) { setScreen('activate'); return; }
            await openMenu();
            setScreen('welcome');
        })();
    }, [openMenu]);

    // idle reset -> welcome (clears the in-progress order)
    const resetIdle = useCallback(() => {
        if (idle.current) clearTimeout(idle.current);
        idle.current = setTimeout(() => {
            if (['menu', 'cart', 'checkout'].includes(screen)) { cart.clear(); setScreen('welcome'); }
        }, IDLE_RESET_MS);
    }, [screen, cart]);
    useEffect(() => { resetIdle(); return () => idle.current && clearTimeout(idle.current); }, [screen, resetIdle]);

    const onActivated = async () => { setNotice(''); await openMenu(); setScreen('welcome'); };

    const onPickLang = (lang) => { setLang(lang); applyRTL(); if (!C.items.length) openMenu(); if (C.defaultType) cart.chooseType(C.defaultType); setScreen('menu'); };

    // stable handler (uses a ref) so memoized menu cards don't re-render on every cart change
    const onItem = useCallback((item) => {
        // customize if it has variations / combo / add-ons / open price, else add 1
        if (item.variations.length || item.comboGroups || item.modifiers?.length || item.openPrice) setSheetItem(item);
        else cartRef.current.addItem(item, { qty: 1 });
    }, []);
    const addFromSheet = (sel, opts) => { cart.addItem(sel, opts); setSheetItem(null); };

    const placeOrder = async () => {
        setBusy(true);
        try {
            const res = await submitOrder(cart.buildPayload(), newKey());
            setCode(res.code || res.order_code || String(res.order_id || ''));
            const typeLabel = cart.orderType === 'take' ? 'Take Away' : cart.orderType === 'delivery' ? 'Delivery' : 'Dine In';
            setCodeMeta({ type: typeLabel, items: `${cart.count} ${cart.count === 1 ? 'item' : 'items'}`, total: `${(C.outlet?.currency || 'SAR')} ${cart.subtotal.toFixed(2)}` });
            cart.clear();
            setScreen('code');
        } catch (e) { setNotice(e.message); } finally { setBusy(false); }
    };

    // Cart "Proceed": auto-pick the type when only one is enabled; skip the details step when the outlet disables it.
    const onProceed = () => {
        const types = C.orderTypes && C.orderTypes.length ? C.orderTypes : ['dine'];
        if (types.length === 1) {
            cart.chooseType(types[0]);
            if (!C.customerDetails) { placeOrder(); return; }  // one type + no details -> straight to order code
        }
        setScreen('checkout');
    };

    const content = () => {
        switch (screen) {
            case 'loading': return <Splash text="Reztra Kiosk" />;
            case 'activate': return <Activate notice={notice} onActivated={onActivated} />;
            case 'welcome': return <Welcome outlet={C.outlet} onPick={onPickLang} />;
            case 'menu': return <Menu cart={cart} onItem={onItem} onViewCart={() => setScreen('cart')} />;
            case 'cart': return <Cart cart={cart} onBack={() => setScreen('menu')} onProceed={onProceed} />;
            case 'checkout': return <Checkout cart={cart} busy={busy} onBack={() => setScreen('cart')} onPlace={placeOrder} />;
            case 'code': return <OrderCode code={code} meta={codeMeta} onDone={() => { cart.clear(); setScreen('welcome'); }} />;
            default: return null;
        }
    };

    return (
        <View className="flex-1 bg-app" onStartShouldSetResponder={() => { resetIdle(); return false; }}>
            <StatusBar hidden />
            {menuErr && screen === 'menu' ? <Splash text={`Could not load the menu.\n${menuErr}`} action={{ label: 'Retry', onPress: openMenu }} /> : content()}
            {sheetItem ? <ItemSheet item={sheetItem} type={cart.orderType} onAdd={addFromSheet} onClose={() => setSheetItem(null)} /> : null}
        </View>
    );
}