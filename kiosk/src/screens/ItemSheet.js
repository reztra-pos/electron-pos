// Customize an item: pick a variation, combo options, add-ons, quantity -> add to cart.
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { Sheet, Stepper, Money, COLORS } from '../ui';
import { unitPrice } from '../lib/order';
import { priceFor } from '../lib/catalog';
import { t, getLang } from '../lib/i18n';

export default function ItemSheet({ item, type, onAdd, onClose }) {
    const ar = getLang() === 'ar';
    const hasVar = item.variations.length > 0;
    const [variantId, setVariantId] = useState(hasVar ? item.variations[0].id : item.id);
    const sel = hasVar ? item.variations.find((v) => v.id === variantId) : item;

    const [combo, setCombo] = useState(() => (sel.comboGroups || []).map((g) => g.options[0]?.food_menu_id));
    const [mods, setMods] = useState([]);
    const [qty, setQty] = useState(1);

    // reset combo/mods when the variation changes
    const onVariant = (v) => {
        setVariantId(v.id);
        setCombo((v.comboGroups || []).map((g) => g.options[0]?.food_menu_id));
        setMods([]);
    };
    const toggleMod = (id) => setMods((m) => m.includes(id) ? m.filter((x) => x !== id) : [...m, id]);
    const setGroup = (gi, foodId) => setCombo((c) => c.map((x, i) => i === gi ? foodId : x));

    const price = useMemo(() => unitPrice(sel, type, mods, combo), [sel, type, mods, combo]);
    const name = ar && sel.name2 ? sel.name2 : sel.name;

    return (
        <Sheet title={ar && item.name2 ? item.name2 : item.name} subtitle={t('customize')} onClose={onClose} size="lg"
            footer={
                <View className="flex-row items-center px-4 py-3" style={{ gap: 12 }}>
                    <Stepper value={qty} onChange={setQty} min={1} big />
                    <Pressable onPress={() => onAdd(sel, { qty, modifiers: mods, comboSelections: combo })}
                        className="flex-1 h-14 rounded-2xl bg-brand items-center justify-center flex-row active:opacity-90">
                        <Text className="text-white font-extrabold text-[17px]">{t('add_to_cart')}</Text>
                        <Money value={price * qty} bold className="text-white font-extrabold text-[17px] ml-3" />
                    </Pressable>
                </View>
            }>
            <ScrollView contentContainerStyle={{ padding: 4 }}>
                {/* variations */}
                {hasVar ? (
                    <Section title={t('choose')}>
                        {item.variations.map((v) => (
                            <Row key={v.id} label={ar && v.name2 ? v.name2 : v.shortName} price={priceFor(v, type)}
                                selected={variantId === v.id} radio onPress={() => onVariant(v)} />
                        ))}
                    </Section>
                ) : null}

                {/* combo groups */}
                {(sel.comboGroups || []).map((g, gi) => (
                    <Section key={gi} title={g.name || t('choose')}>
                        {g.options.map((o) => (
                            <Row key={o.food_menu_id} label={o.name}
                                price={Number(o.prices?.[type === 'take' ? 'take_away' : 'dine_in']) || 0}
                                selected={combo[gi] === o.food_menu_id} radio onPress={() => setGroup(gi, o.food_menu_id)} />
                        ))}
                    </Section>
                ))}

                {/* add-ons */}
                {sel.modifiers?.length ? (
                    <Section title={t('add')}>
                        {sel.modifiers.map((m) => (
                            <Row key={m.id} label={m.name} price={m.price} selected={mods.includes(m.id)} onPress={() => toggleMod(m.id)} />
                        ))}
                    </Section>
                ) : null}

                {sel.promotion ? (
                    <View className="mx-2 mt-2 mb-1 rounded-xl px-3 py-2" style={{ backgroundColor: '#FDE7F3' }}>
                        <Text className="text-[13px] font-bold" style={{ color: '#BE185D' }}>
                            {sel.promotion.type === 2 ? `Buy ${sel.promotion.buy_qty} get ${sel.promotion.free_qty} free` : (sel.promotion.text || 'Offer')}
                        </Text>
                    </View>
                ) : null}
            </ScrollView>
        </Sheet>
    );
}

function Section({ title, children }) {
    return (
        <View className="mb-2">
            <Text className="text-[13px] font-extrabold text-ink-2 uppercase tracking-wide mx-2 mt-2 mb-1">{title}</Text>
            {children}
        </View>
    );
}

function Row({ label, price, selected, radio, onPress }) {
    return (
        <Pressable onPress={onPress} className="flex-row items-center mx-2 my-1 px-3 h-14 rounded-xl active:opacity-80"
            style={{ backgroundColor: selected ? '#EEF2FF' : COLORS.card, borderWidth: 1.5, borderColor: selected ? COLORS.brand : COLORS.line }}>
            <View className="w-6 h-6 items-center justify-center rounded-md mr-3"
                style={{ borderRadius: radio ? 12 : 6, borderWidth: 2, borderColor: selected ? COLORS.brand : COLORS.line, backgroundColor: selected ? COLORS.brand : 'transparent' }}>
                {selected ? <Check size={15} color="#fff" /> : null}
            </View>
            <Text className="flex-1 text-[15.5px] font-semibold text-ink">{label}</Text>
            {price ? <Money value={price} sign="+" className="text-[14px] text-ink-2 font-bold" /> : null}
        </Pressable>
    );
}
