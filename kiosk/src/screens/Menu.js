// Kiosk menu: categories + Veg/Bev/Offers/Combo filters + search, big item grid, floating cart.
import React, { memo, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Search, X, Leaf, CupSoda, Tag as TagIcon, Boxes, ShoppingCart } from 'lucide-react-native';
import { C, priceFor, comboExtra, needsOptions } from '../lib/catalog';
import { COLORS, Money, tintFor, useLayout, useTheme } from '../ui';
import { t, getLang } from '../lib/i18n';

const FLAGS = [
    { key: 'veg', icon: Leaf, tint: '#16a34a' },
    { key: 'beverage', icon: CupSoda, tint: '#2563eb' },
    { key: 'promo', icon: TagIcon, tint: '#db2777' },
    { key: 'combo', icon: Boxes, tint: '#d97706' },
];

function useKioskFilter() {
    const [cat, setCat] = useState('all');
    const [flags, setFlags] = useState({});
    const [query, setQuery] = useState('');
    const toggle = (k) => setFlags((f) => ({ ...f, [k]: !f[k] }));
    const items = useMemo(() => {
        const q = query.trim().toLowerCase();
        return C.items.filter((it) => {
            if (cat !== 'all' && it.cat !== cat) return false;
            if (flags.veg && !it.veg) return false;
            if (flags.beverage && !it.beverage) return false;
            if (flags.promo && !it.promotion) return false;
            if (flags.combo && !it.combo) return false;
            if (it.unavailable) return false;
            if (!q) return true;
            return it.name.toLowerCase().includes(q) || (it.name2 || '').includes(query.trim())
                || it.variations.some((v) => v.name.toLowerCase().includes(q));
        });
    }, [cat, flags, query]);
    return { cat, setCat, flags, toggle, query, setQuery, items };
}

export default function Menu({ cart, onItem, onViewCart }) {
    const { width } = useLayout();
    const { scheme } = useTheme();
    const f = useKioskFilter();
    const ar = getLang() === 'ar';
    const columns = width > 1100 ? 4 : width > 760 ? 3 : 2;
    const cardW = Math.floor((width - 24) / columns) - 12;

    const counts = useMemo(() => C.items.reduce((m, it) => ({ ...m, [it.cat]: (m[it.cat] || 0) + 1 }), {}), []);

    return (
        <View className="flex-1 bg-app">
            {/* header */}
            <View className="px-4 pt-4 pb-2 bg-card border-b border-line">
                <View className="flex-row items-center">
                    <Text className="text-[22px] font-extrabold text-ink flex-1">{C.outlet?.name || 'Reztra'}</Text>
                    <View className="h-11 bg-app rounded-2xl border border-line flex-row items-center px-3" style={{ width: 280 }}>
                        <Search size={18} color={COLORS.ink3} />
                        <TextInput value={f.query} onChangeText={f.setQuery} placeholder={t('search')} placeholderTextColor={COLORS.ink3}
                            className="flex-1 ml-2 text-[15px] text-ink" />
                        {f.query ? <Pressable onPress={() => f.setQuery('')}><X size={18} color={COLORS.ink3} /></Pressable> : null}
                    </View>
                </View>
                {/* flag filters */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3" contentContainerStyle={{ gap: 8 }}>
                    {FLAGS.map(({ key, icon: Icon, tint }) => {
                        const on = !!f.flags[key];
                        return (
                            <Pressable key={key} onPress={() => f.toggle(key)}
                                className="flex-row items-center rounded-full px-4 h-10 active:opacity-80"
                                style={{ backgroundColor: on ? tint : COLORS.app, borderWidth: 1, borderColor: on ? tint : COLORS.line }}>
                                <Icon size={16} color={on ? '#fff' : tint} />
                                <Text className="ml-1.5 font-bold text-[14px]" style={{ color: on ? '#fff' : COLORS.ink }}>{t(key)}</Text>
                            </Pressable>
                        );
                    })}
                </ScrollView>
                {/* categories */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-2" contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
                    <Cat label={t('all')} active={f.cat === 'all'} onPress={() => f.setCat('all')} />
                    {C.categories.filter((c) => counts[c.id]).map((c) => (
                        <Cat key={c.id} label={ar && c.name2 ? c.name2 : c.name} active={f.cat === c.id} onPress={() => f.setCat(c.id)} />
                    ))}
                </ScrollView>
            </View>

            {/* grid */}
            <FlatList data={f.items} key={columns} numColumns={columns} keyExtractor={(it) => String(it.id)}
                contentContainerStyle={{ padding: 6, paddingBottom: 120 }}
                renderItem={({ item }) => (
                    <Card item={item} width={cardW} qty={cart.lines.filter((l) => l.item.id === item.id).reduce((s, l) => s + l.qty, 0)}
                        type={cart.orderType} scheme={scheme} ar={ar} onPress={() => onItem(item)} />
                )}
                ListEmptyComponent={<Text className="text-ink-3 text-center mt-16 text-[16px]">{t('search')}…</Text>} />

            {/* floating cart */}
            {cart.count > 0 ? (
                <View className="absolute left-0 right-0 bottom-0 p-4">
                    <Pressable onPress={onViewCart} accessibilityRole="button"
                        className="bg-brand rounded-2xl flex-row items-center px-5 h-16 active:opacity-90" style={{ elevation: 6 }}>
                        <View className="w-9 h-9 rounded-full bg-white/20 items-center justify-center">
                            <ShoppingCart size={20} color="#fff" />
                        </View>
                        <Text className="text-white font-extrabold text-[17px] ml-3 flex-1">
                            {cart.count} {t('items')}
                        </Text>
                        <Money value={cart.subtotal} bold className="text-white font-extrabold text-[19px] mr-3" />
                        <View className="bg-white/20 rounded-xl px-4 h-10 items-center justify-center">
                            <Text className="text-white font-extrabold text-[15px]">{t('view_cart')}</Text>
                        </View>
                    </Pressable>
                </View>
            ) : null}
        </View>
    );
}

function Cat({ label, active, onPress }) {
    return (
        <Pressable onPress={onPress} className="rounded-full px-5 h-11 items-center justify-center active:opacity-80"
            style={{ backgroundColor: active ? COLORS.brand : COLORS.card, borderWidth: 1, borderColor: active ? COLORS.brand : COLORS.line }}>
            <Text className="font-bold text-[15px]" style={{ color: active ? '#fff' : COLORS.ink }}>{label}</Text>
        </Pressable>
    );
}

function shownPrice(it, type) {
    if (it.variations.length) return Math.min(...it.variations.map((v) => priceFor(v, type)));
    return priceFor(it, type) + comboExtra(it, [], type);
}

const Card = memo(function Card({ item, width, qty, type, scheme, ar, onPress }) {
    const [bg, fg] = tintFor(item.tint, scheme);
    const Art = item.art;
    return (
        <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={item.name}
            className={`bg-card rounded-card p-2.5 pb-3 m-1.5 ${qty ? 'border-2 border-brand' : 'border border-line'} active:opacity-80`} style={{ width }}>
            <View className="h-[110px] rounded-xl items-center justify-center overflow-hidden" style={{ backgroundColor: bg }}>
                <Art size={44} color={fg} strokeWidth={1.5} />
                {item.combo ? <Badge text="COMBO" color="#D97706" pos="tl" /> : null}
                {item.promotion ? <Badge text={item.promotion.type === 2 ? `BUY ${item.promotion.buy_qty} GET ${item.promotion.free_qty}` : t('promo').toUpperCase()} color="#DB2777" pos="br" /> : null}
            </View>
            {qty ? <View className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-brand border-[3px] border-card items-center justify-center"><Text className="text-white text-[13px] font-extrabold">{qty}</Text></View> : null}
            <Text numberOfLines={2} className="text-[15px] font-bold text-ink mt-2 mx-0.5">{ar && item.name2 ? item.name2 : item.name}</Text>
            <View className="flex-row items-baseline mt-1 mx-0.5">
                {item.variations.length ? <Text className="text-[12px] text-ink-3 mr-1">From</Text> : null}
                <Money value={shownPrice(item, type)} bold className="text-[16px] font-extrabold text-brand" />
            </View>
        </Pressable>
    );
});

function Badge({ text, color, pos }) {
    const p = pos === 'tl' ? 'top-1.5 left-1.5' : 'bottom-1.5 right-1.5';
    return (
        <View className={`absolute ${p} rounded-md px-1.5 py-0.5`} style={{ backgroundColor: color }}>
            <Text className="text-white text-[9.5px] font-extrabold">{text}</Text>
        </View>
    );
}
