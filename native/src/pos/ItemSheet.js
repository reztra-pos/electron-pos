// Item options: quantity, price (open price, or change the menu price), modifiers with their price (0 allowed), combo choices,
// item discount, note.
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Trash2, Check } from 'lucide-react-native';
import { C, priceFor, comboExtra } from '../lib/catalog';
import { money } from '../lib/format';
import { Btn, COLORS, Field, Input, Keypad, Money, Segment, Sheet, Stepper, useLayout } from '../ui';
import { tr } from '../lib/i18n';

export function ItemSheet({ pos, item, line, onClose }) {
    const { isTablet } = useLayout();
    const [qty, setQty] = useState(line?.qty || 1);
    const [mods, setMods] = useState(line?.mods?.map((m) => ({ ...m, entered: String(m.price) })) || []);
    const [note, setNote] = useState(line?.note || '');
    const [open, setOpen] = useState(line?.openPrice ? String(line.price) : '');
    const [discMode, setDiscMode] = useState(line?.discRaw ? 'fixed' : 'percent');
    const [disc, setDisc] = useState(line?.discRaw ? String(line.discRaw) : line?.disc ? String(line.disc) : '');
    const [combo, setCombo] = useState(() => line?.comboSelections?.length ? line.comboSelections : (item.comboGroups || []).map((g) => g.options[0]?.food_menu_id).filter(Boolean));
    const kitchenLine = !!line?.lineId;
    const listPrice = kitchenLine ? line.price : priceFor(item, pos.orderType, pos.partner) + comboExtra(item, combo, pos.orderType);
    // Price of a normal item can be changed for this order. null = menu price (follows order type / combo choice).
    const [custom, setCustom] = useState(line?.priceEdited && !line?.openPrice ? String(line.price) : null);
    const customOn = !item.openPrice && custom != null && custom.trim() !== '';
    const priceBad = (customOn && !(Number(custom) >= 0)) || (item.openPrice && open.trim() !== '' && !(Number(open) >= 0));
    const price = item.openPrice ? Number(open) || 0 : customOn ? Number(custom) || 0 : listPrice;
    const priceEdited = customOn && Number(custom) !== listPrice;
    const unit = price + mods.reduce((s, m) => s + (Number(m.price) || 0), 0);
    const modBad = mods.some((m) => String(m.entered ?? '').trim() !== '' && !(Number(m.entered) >= 0));
    const promoDisc = item.promotion?.type === 1 && !!item.promotion.discount;
    const discOn = C.settings.item_discount !== false && !promoDisc && !item.openPrice;
    const discNum = Number(disc) || 0;
    const discBad = discOn && discNum > 0 && (discMode === 'percent' ? discNum > 100 : discNum > price);
    const off = discOn && !discBad && discNum > 0 ? (discMode === 'percent' ? Math.round(price * discNum) / 100 : discNum) * qty : 0;
    // only an open-price item needs a price typed in; a modifier price may be 0
    const needPrice = item.openPrice && !(Number(open) > 0);

    const toggle = (m) => setMods((ms) => (ms.some((x) => x.id === m.id) ? ms.filter((x) => x.id !== m.id) : [...ms, { ...m, price: m.openPrice ? 0 : m.price, entered: m.openPrice ? '' : String(m.price) }]));
    // empty = 0
    const setModPrice = (id, v) => setMods((ms) => ms.map((x) => (x.id === id ? { ...x, entered: v, price: Number(v) || 0 } : x)));
    const pickCombo = (g, id) => setCombo((c) => [...c.filter((x) => !g.options.some((o) => o.food_menu_id === x)), id]);
    // open price: typed on the app's own number pad. The phone keyboard inside this sheet was slow or did not open
    // at all on the PDA (Sunmi): autoFocus in a sliding Modal loses the keyboard request, and the system keyboard is slow.
    const keyOpen = (k) => setOpen((v) => {
        if (k === 'del') return v.slice(0, -1);
        if (k === '.') return v.includes('.') ? v : (v === '' ? '0.' : v + '.');
        const dot = v.indexOf('.');
        if (dot >= 0 && v.length - dot > 2) return v;      // 2 decimals max
        if (v === '0') return k;                            // no leading zero
        return v.length >= 9 ? v : v + k;
    });

    const save = () => {
        const data = {
            qty: Math.max(1, qty), mods: mods.map(({ entered, ...m }) => ({ ...m, price: Number(m.price) || 0 })), note: note.trim(), price, priceEdited,
            disc: discOn && discMode === 'percent' && discNum > 0 ? discNum : 0,
            discRaw: discOn && discMode === 'fixed' && discNum > 0 ? String(discNum) : null,
            comboSelections: item.comboGroups ? combo : [],
        };
        if (line) pos.updateLine(line.key, { ...data, openPrice: !!item.openPrice });
        else pos.addToCart(item, data);
        onClose();
    };

    const left = (
        <View style={{ flex: 1 }}>
            <View className="flex-row items-center justify-between mb-3">
                <Text className="text-ink-2">{item.code}{item.openPrice ? '' : tr(" · {v1} each", { v1: money(listPrice) })}</Text>
                <Stepper big value={qty} min={1} onChange={(v) => setQty(Math.max(1, v))} />
            </View>
            {item.openPrice ? (
                <Field label={tr("Price ({currency})", { currency: C.outlet.currency })} error={priceBad ? tr("Enter a valid price.") : null}>
                    <View className="h-12 rounded-xl border border-brand bg-card px-3 justify-center">
                        <Text className={open ? 'text-[20px] font-extrabold text-ink' : 'text-[15px] text-ink-3'}>{open || tr("Enter the price")}</Text>
                    </View>
                    <Keypad onKey={keyOpen} className="mt-2" keyClass="h-12" />
                </Field>
            ) : (
                <Field label={tr("Price ({currency})", { currency: C.outlet.currency })} error={priceBad ? tr("Enter a valid price.") : null}>
                    <View className="flex-row items-center" style={{ gap: 8 }}>
                        <Input accessibilityLabel={tr("Item price")} keyboardType="decimal-pad" value={custom ?? String(listPrice)} onChangeText={setCustom} selectTextOnFocus className="flex-1" />
                        {priceEdited ? <Btn size="sm" label={tr("Menu price")} onPress={() => setCustom(null)} /> : null}
                    </View>
                    {priceEdited ? <Text className="text-warn text-[12px] font-semibold mt-1">{tr("Changed from the menu price {v1}", { v1: money(listPrice) })}</Text> : null}
                </Field>
            )}
            {discOn ? (
                <Field label={tr("Item discount")} error={discBad ? (discMode === 'percent' ? tr("A percentage cannot be more than 100%.") : tr("Discount cannot be more than the item price.")) : null}>
                    <View className="flex-row items-center" style={{ gap: 8 }}>
                        <Input keyboardType="decimal-pad" value={disc} onChangeText={setDisc} placeholder="0" className="flex-1" />
                        <Segment className="w-40" options={[{ value: 'percent', label: '%' }, { value: 'fixed', label: 'each' }]} value={discMode} onChange={setDiscMode} />
                    </View>
                </Field>
            ) : null}
            <Field label={tr("Preparation note")}><Input value={note} onChangeText={setNote} placeholder={tr("e.g. less spicy, sauce on the side")} /></Field>
        </View>
    );
    const right = (item.comboGroups?.length || item.modifiers.length || item.promotion) ? (
        <View style={{ flex: 1 }}>
            {item.promotion ? (
                <View className="bg-[#DB2777]/15 rounded-xl p-3 mb-3">
                    <Text className="text-[#DB2777] font-extrabold">{tr("PROMO")}{item.promotion.text ? ` · ${item.promotion.text}` : ''}</Text>
                    {item.promotion.type === 2 ? <Text className="text-ink-2 text-[13px] mt-1">{tr("Buy")} {item.promotion.buy_qty}{tr(", get")} {item.promotion.free_qty} {tr("free — added by the server.")}</Text>
                        : <Text className="text-ink-2 text-[13px] mt-1">{tr("Discount")} {item.promotion.discount} {tr("applied by the server.")}</Text>}
                </View>
            ) : null}
            {(item.comboGroups || []).map((g) => (
                <View key={g.group_name} className="mb-3">
                    <Text className="text-[12.5px] font-semibold text-ink-2 mb-1.5">{g.group_name}</Text>
                    <View className="flex-row flex-wrap" style={{ gap: 8 }}>
                        {g.options.map((o) => {
                            const on = combo.includes(o.food_menu_id);
                            return <Pressable key={o.food_menu_id} onPress={() => pickCombo(g, o.food_menu_id)} className={`px-3 h-10 rounded-xl flex-row items-center border ${on ? 'bg-brand-tint border-brand' : 'bg-card border-line'}`}>
                                {on ? <Check size={15} color={COLORS.brand} /> : null}<Text className={`ml-1 font-semibold ${on ? 'text-brand-dark' : 'text-ink'}`}>{o.name}</Text></Pressable>;
                        })}
                    </View>
                </View>
            ))}
            {item.modifiers.length ? <Text className="text-[12.5px] font-semibold text-ink-2 mb-1.5">{tr("Modifiers")}</Text> : null}
            <View className="flex-row flex-wrap" style={{ gap: 8 }}>
                {item.modifiers.map((m) => {
                    const sel = mods.find((x) => x.id === m.id);
                    return (
                        <View key={m.id} className="flex-row items-center">
                            <Pressable onPress={() => toggle(m)} className={`px-3 h-11 rounded-xl flex-row items-center border ${sel ? 'bg-brand-tint border-brand' : 'bg-card border-line'}`}>
                                {sel ? <Check size={15} color={COLORS.brand} /> : null}
                                <Text className={`ml-1 font-semibold ${sel ? 'text-brand-dark' : 'text-ink'}`}>{m.name}{m.openPrice ? '' : ` +${money(m.price)}`}</Text>
                            </Pressable>
                            {sel ? <Input accessibilityLabel={tr("Price of {name}", { name: m.name })} keyboardType="decimal-pad" value={sel.entered} onChangeText={(v) => setModPrice(m.id, v)} placeholder="0" selectTextOnFocus className="w-24 ml-2 h-11" /> : null}
                        </View>
                    );
                })}
            </View>
        </View>
    ) : null;

    return (
        <Sheet title={item.name} subtitle={item.name2} onClose={onClose} size={right ? 'lg' : 'md'}
            footer={<>
                {line ? <Btn icon={Trash2} label={tr("Remove")} onPress={() => { pos.removeLine(line.key); onClose(); }} textClass="text-danger" /> : null}
                <Btn label={tr("Cancel")} onPress={onClose} className="flex-1" />
                <Btn variant="primary" className="flex-[2]" disabled={needPrice || discBad || priceBad || modBad} onPress={save}
                    label={`${line ? tr('Update item') : tr('Add to order')} · ${money(unit * Math.max(1, qty) - off)}`} />
            </>}>
            {isTablet && right ? <View className="flex-row" style={{ gap: 20 }}>{left}{right}</View> : <View>{left}{right ? <View className="mt-2">{right}</View> : null}</View>}
        </Sheet>
    );
}

export function VariationSheet({ pos, item, onClose }) {
    return (
        <Sheet title={item.name} subtitle={tr("Choose a size / variation")} onClose={onClose} size="md">
            <View className="flex-row flex-wrap" style={{ gap: 10 }}>
                {item.variations.map((v) => (
                    <Pressable key={v.id} onPress={() => { onClose(); setTimeout(() => pos.onItemPress({ ...v, variations: [] }), 50); }} disabled={v.unavailable}
                        className={`bg-card border border-line rounded-2xl p-3 min-w-[150px] ${v.unavailable ? 'opacity-40' : ''}`}>
                        <Text className="font-bold text-ink text-[15px]">{v.shortName}</Text>
                        <Money value={priceFor(v, pos.orderType, pos.partner)} bold className="text-[15px] font-extrabold text-brand mt-1" />
                    </Pressable>
                ))}
            </View>
        </Sheet>
    );
}