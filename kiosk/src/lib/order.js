// Kiosk cart: add / customize / price items, compute promo free qty, build the submit payload.
// Totals here are indicative for the customer — the counter invoice (POS) is the authoritative one.
import { useCallback, useMemo, useState } from 'react';
import { C, priceFor, comboExtra, ORDER_TYPES } from './catalog';

const sig = (itemId, mods, combo) => `${itemId}|${[...(mods || [])].sort().join(',')}|${[...(combo || [])].sort().join(',')}`;

export function unitPrice(item, type, modifiers = [], comboSelections = []) {
    let p = priceFor(item, type);
    p += comboExtra(item, comboSelections, type);
    for (const mid of modifiers) {
        const m = item.modifiers.find((x) => x.id === mid);
        if (m) p += Number(m.price) || 0;
    }
    return p;
}

/** buy X get Y free -> number of free units for a line qty (promotion type 2) */
export function freeQty(item, qty) {
    const pr = item?.promotion;
    if (!pr || pr.type !== 2) return 0;
    const buy = Number(pr.buy_qty) || 0, get = Number(pr.free_qty) || 0;
    if (buy <= 0 || get <= 0) return 0;
    return Math.floor(qty / (buy + get)) * get;
}

export function useCart() {
    const [lines, setLines] = useState([]);
    const [orderType, setType] = useState('dine');     // 'dine' | 'take'
    const [customer, setCustomer] = useState({ name: '', phone: '' });

    const addItem = useCallback((item, { qty = 1, modifiers = [], comboSelections = [] } = {}) => {
        setLines((ls) => {
            const key = sig(item.id, modifiers, comboSelections);
            const i = ls.findIndex((l) => l.key === key);
            if (i >= 0) { const c = [...ls]; c[i] = { ...c[i], qty: c[i].qty + qty }; return c; }
            return [...ls, { key, item, qty, modifiers, comboSelections,
                price: unitPrice(item, orderType, modifiers, comboSelections) }];
        });
    }, [orderType]);

    const setQty = useCallback((key, qty) => setLines((ls) =>
        qty <= 0 ? ls.filter((l) => l.key !== key) : ls.map((l) => l.key === key ? { ...l, qty } : l)), []);
    const remove = useCallback((key) => setLines((ls) => ls.filter((l) => l.key !== key)), []);
    const clear = useCallback(() => { setLines([]); setCustomer({ name: '', phone: '' }); setType('dine'); }, []);

    const chooseType = useCallback((tk) => {
        setType(tk);
        setLines((ls) => ls.map((l) => ({ ...l, price: unitPrice(l.item, tk, l.modifiers, l.comboSelections) })));
    }, []);

    const count = useMemo(() => lines.reduce((s, l) => s + l.qty, 0), [lines]);
    const subtotal = useMemo(() => lines.reduce((s, l) => s + l.price * l.qty, 0), [lines]);

    const buildPayload = useCallback(() => ({
        order_type: ORDER_TYPES[orderType].id,
        customer: (customer.name || customer.phone) ? { name: customer.name || 'Walk-in Customer', phone: customer.phone || '' } : null,
        source: 'kiosk',
        items: lines.map((l) => ({
            food_menu_id: l.item.id,
            qty: l.qty,
            free_qty: freeQty(l.item, l.qty),
            modifiers: l.modifiers.map((id) => ({ id })),
            combo_selections: l.comboSelections,
            unit_price: l.price,
            note: '',
        })),
    }), [lines, orderType, customer]);

    return { lines, count, subtotal, orderType, customer, setCustomer,
             addItem, setQty, remove, clear, chooseType, buildPayload };
}
