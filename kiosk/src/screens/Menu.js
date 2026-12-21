// Kiosk menu. Phone = category cards + row list (design 07). Tablet (landscape) = left category rail
// + 3-col grid + always-visible right cart panel. Category + Veg/Bev/Promo/Combo + search all filter live.
import React, { memo, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Search, X, Leaf, CupSoda, Tag as TagIcon, Boxes, LayoutGrid, Plus, ShoppingCart, UtensilsCrossed, Trash2 } from 'lucide-react-native';
import { C, priceFor, comboExtra } from '../lib/catalog';
import { COLORS, Money, Stepper, tintFor, useLayout, useTheme } from '../ui';
import { freeInfo } from '../lib/order';
import { t, getLang } from '../lib/i18n';

const FLAGS = [
    { key: 'veg', icon: Leaf, tint: '#16A34A' },
    { key: 'beverage', icon: CupSoda, tint: '#2563EB' },
    { key: 'promo', icon: TagIcon, tint: '#DB2777' },
    { key: 'combo', icon: Boxes, tint: '#D97706' },
];

function useKioskFilter() {
    const [cat, setCat] = useState('all');
    const [flags, setFlags] = useState({});
    const [query, setQuery] = useState('');
    const toggle = (k) => setFlags((f) => ({ ...f, [k]: !f[k] }));
    const anyFlag = !!(flags.veg || flags.beverage || flags.promo || flags.combo);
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
            return it.name.toLowerCase().includes(q) || (it.name2 || '').includes(query.trim()) || it.variations.some((v) => v.name.toLowerCase().includes(q));
        });
    }, [cat, flags, query]);
    return { cat, setCat, flags, toggle, clearFlags: () => setFlags({}), anyFlag, query, setQuery, items };
}
const shownPrice = (it, type) => it.variations.length ? Math.min(...it.variations.map((v) => priceFor(v, type))) : priceFor(it, type) + comboExtra(it, [], type);
const badgeOf = (item) => item.combo ? { t: 'COMBO', c: '#2563EB' }
    : item.promotion ? { t: item.promotion.type === 2 ? `BUY ${item.promotion.buy_qty} GET ${item.promotion.free_qty}` : t('promo').toUpperCase(), c: '#E11D48' }
        : item.veg ? { t: 'VEG', c: '#16A34A' } : null;

export default function Menu({ cart, onItem, onViewCart }) {
    const { isTablet, width } = useLayout();
    const { scheme } = useTheme();
    const f = useKioskFilter();
    const ar = getLang() === 'ar';
    const counts = useMemo(() => { const m = {}; for (const it of C.items) m[it.cat] = (m[it.cat] || 0) + 1; return m; }, []);

    // render the shell instantly; defer the heavy item grid one tick so it never blocks the screen transition
    const [ready, setReady] = useState(false);
    useEffect(() => {
        const ric = global.requestIdleCallback;
        if (ric) { const id = ric(() => setReady(true), { timeout: 300 }); return () => global.cancelIdleCallback && global.cancelIdleCallback(id); }
        const id = setTimeout(() => setReady(true), 0);
        return () => clearTimeout(id);
    }, []);
    const Loading = (
        <View className="flex-1 items-center justify-center" style={{ minHeight: 200 }}>
            <ActivityIndicator size="large" color={COLORS.brand} />
            <Text className="text-ink-3 text-[15px] mt-3">{t('loading_menu') || 'Loading menu…'}</Text>
        </View>
    );
    const cats = C.categories.filter((c) => counts[c.id]);
    const activeCatName = f.cat === 'all' ? t('all') : (() => { const c = cats.find((x) => x.id === f.cat); return c ? (ar && c.name2 ? c.name2 : c.name) : ''; })();
    const logo = C.outlet?.logo;
    const qtyOf = (id) => cart.lines.filter((l) => l.item.id === id).reduce((s, l) => s + l.qty, 0);

    // tablet grid: measure the centre column and fit cards (min ~210dp each) so nothing clips
    // width-based grid computed up-front from window width (centre = window − rail 84 − cart 320 − padding 48 − gaps 36),
    // so the grid is correct on the FIRST paint (no "broken then aligns" flash, no extra layout pass).
    const GRID_GAP = 14;
    const centerW = Math.max(220, width - 488);
    const cols = centerW >= 860 ? 5 : centerW >= 650 ? 4 : centerW >= 440 ? 3 : 2;
    const cardW = Math.floor((centerW - (cols - 1) * GRID_GAP) / cols);

    const SearchBox = (
        <View className="flex-1 h-12 bg-card rounded-2xl border border-line flex-row items-center px-3">
            <Search size={18} color={COLORS.ink3} />
            <TextInput value={f.query} onChangeText={f.setQuery} placeholder={t('search')} placeholderTextColor={COLORS.ink3} className="flex-1 ml-2 text-[15px] text-ink" />
            {f.query ? <Pressable onPress={() => f.setQuery('')}><X size={18} color={COLORS.ink3} /></Pressable> : null}
        </View>
    );
    const SubFilters = (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            <Pill label={t('all')} active={!f.anyFlag} onPress={f.clearFlags} />
            {FLAGS.map(({ key, icon: Icon, tint }) => {
                const on = !!f.flags[key];
                return (
                    <Pressable key={key} onPress={() => f.toggle(key)} className="flex-row items-center rounded-full px-3.5 h-9 active:opacity-80"
                        style={{ backgroundColor: on ? tint : COLORS.card, borderWidth: 1, borderColor: on ? tint : COLORS.line }}>
                        <Icon size={14} color={on ? '#fff' : tint} />
                        <Text className="ml-1.5 font-bold text-[13px]" style={{ color: on ? '#fff' : COLORS.ink }}>{t(key)}</Text>
                    </Pressable>
                );
            })}
        </ScrollView>
    );
    const Logo = ({ s }) => (
        <View className="rounded-xl bg-brand items-center justify-center overflow-hidden" style={{ width: s, height: s }}>
            {logo ? <Image source={{ uri: logo }} style={{ width: s, height: s, resizeMode: 'cover' }} /> : <UtensilsCrossed size={s * 0.5} color="#fff" />}
        </View>
    );

    // ---------- TABLET ----------
    if (isTablet) {
        return (
            <View className="flex-1 bg-app">
                <View className="flex-row items-center px-6 pt-5 pb-2" style={{ gap: 14 }}>
                    <Logo s={52} />
                    {SearchBox}
                    <View style={{ maxWidth: 520 }}>{SubFilters}</View>
                </View>
                <View className="flex-1 flex-row px-6 pb-6" style={{ gap: 18 }}>
                    {/* left rail (slim fixed width; ScrollView width alone isn't reliable in a flex row) */}
                    <View style={{ width: 84 }}>
                        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
                            <CatCard label={t('all')} Icon={LayoutGrid} iconColor={COLORS.brand} active={f.cat === 'all'} onPress={() => f.setCat('all')} big full />
                            {cats.map((c) => { const [, fg] = tintFor(c.tint, scheme); return <CatCard key={c.id} label={ar && c.name2 ? c.name2 : c.name} Icon={c.art} iconColor={fg} active={f.cat === c.id} onPress={() => f.setCat(c.id)} big full />; })}
                        </ScrollView>
                    </View>
                    {/* grid (virtualized) */}
                    <View className="flex-1">
                        <Text className="text-[22px] font-extrabold text-ink mb-3">{activeCatName}</Text>
                        {!ready ? Loading : (
                            <FlatList data={f.items} key={cols} numColumns={cols} keyExtractor={(it) => String(it.id)}
                                columnWrapperStyle={{ gap: GRID_GAP }} contentContainerStyle={{ gap: GRID_GAP, paddingBottom: 20 }}
                                removeClippedSubviews initialNumToRender={9} maxToRenderPerBatch={9} windowSize={5} showsVerticalScrollIndicator={false}
                                renderItem={({ item }) => <GridCard item={item} width={cardW} scheme={scheme} ar={ar} type={cart.orderType} qty={qtyOf(item.id)} onPress={onItem} />}
                                ListEmptyComponent={<Text className="text-ink-3 text-[16px] mt-10">{t('search')}…</Text>} />
                        )}
                    </View>
                    {/* cart panel */}
                    <View className="w-[320px] bg-card rounded-2xl border border-line p-5">
                        <View className="flex-row items-center"><ShoppingCart size={20} color={COLORS.brand} /><Text className="text-[18px] font-extrabold text-ink ml-2">{t('your_order')}</Text></View>
                        {cart.lines.length === 0 ? (
                            <View className="flex-1 items-center justify-center"><Text className="text-ink-3 text-[15px]">{t('empty_cart')}</Text></View>
                        ) : (
                            <ScrollView className="flex-1 mt-3" showsVerticalScrollIndicator={false}>
                                {cart.lines.map((l) => {
                                    const free = freeInfo(l.item, l.qty);
                                    return (
                                        <View key={l.key}>
                                            <View className="py-2.5 border-b border-line">
                                                <View className="flex-row items-center">
                                                    <Text className="flex-1 text-[14.5px] font-bold text-ink" numberOfLines={1}>{ar && l.item.name2 ? l.item.name2 : l.item.name}</Text>
                                                    <Money value={l.price * l.qty} bold className="text-ink font-extrabold ml-2" />
                                                </View>
                                                <View className="flex-row items-center justify-between mt-2">
                                                    <Stepper value={l.qty} onChange={(q) => cart.setQty(l.key, q)} min={0} />
                                                    <Pressable onPress={() => cart.remove(l.key)} className="w-9 h-9 items-center justify-center active:opacity-60"><Trash2 size={17} color={COLORS.danger} /></Pressable>
                                                </View>
                                            </View>
                                            {free ? (
                                                <View className="flex-row items-center py-2 px-2 rounded-lg mt-1" style={{ backgroundColor: COLORS.okBg }}>
                                                    <View className="rounded px-1.5 py-0.5" style={{ backgroundColor: '#16A34A' }}><Text className="text-white text-[9px] font-extrabold">{t('free')}</Text></View>
                                                    <Text className="flex-1 text-[13px] font-bold ml-2" style={{ color: COLORS.ok }} numberOfLines={1}>{ar && free.name2 ? free.name2 : free.name}</Text>
                                                    <Text className="font-extrabold" style={{ color: COLORS.ok }}>0.00</Text>
                                                </View>
                                            ) : null}
                                        </View>
                                    );
                                })}
                            </ScrollView>
                        )}
                        <View className="flex-row justify-between items-center my-3"><Text className="text-[17px] font-extrabold text-ink">{t('total')}</Text><Money value={cart.subtotal} bold className="text-[22px] font-extrabold text-brand" /></View>
                        <Pressable onPress={onViewCart} disabled={!cart.count} className={`h-16 rounded-2xl items-center justify-center ${cart.count ? 'bg-brand active:opacity-90' : 'bg-chip'}`}>
                            <Text className={`font-extrabold text-[17px] ${cart.count ? 'text-white' : 'text-ink-3'}`}>{t('view_cart')}</Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        );
    }

    // ---------- PHONE ----------
    return (
        <View className="flex-1 bg-app">
            <View className="flex-row items-center px-4 pt-4 pb-1" style={{ gap: 10 }}>
                <Logo s={40} />
                {SearchBox}
                <Pressable onPress={onViewCart} className="w-11 h-11 rounded-xl bg-card border border-line items-center justify-center">
                    <ShoppingCart size={20} color={COLORS.brand} />
                    {cart.count > 0 ? <View className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 rounded-full bg-danger items-center justify-center px-1"><Text className="text-white text-[11px] font-extrabold">{cart.count}</Text></View> : null}
                </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-2" contentContainerStyle={{ gap: 10, paddingHorizontal: 16, paddingVertical: 4 }}>
                <CatCard label={t('all')} Icon={LayoutGrid} iconColor={COLORS.brand} active={f.cat === 'all'} onPress={() => f.setCat('all')} />
                {cats.map((c) => { const [, fg] = tintFor(c.tint, scheme); return <CatCard key={c.id} label={ar && c.name2 ? c.name2 : c.name} Icon={c.art} iconColor={fg} active={f.cat === c.id} onPress={() => f.setCat(c.id)} />; })}
            </ScrollView>
            <View className="mt-2 px-4">{SubFilters}</View>
            <Text className="text-[18px] font-extrabold text-ink px-5 pt-3 pb-1">{activeCatName}</Text>
            {!ready ? Loading : (
                <FlatList data={f.items} keyExtractor={(it) => String(it.id)} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 4, paddingBottom: cart.count > 0 ? 110 : 24 }}
                    removeClippedSubviews initialNumToRender={8} maxToRenderPerBatch={8} windowSize={5}
                    renderItem={({ item }) => <Row item={item} scheme={scheme} ar={ar} type={cart.orderType} qty={qtyOf(item.id)} onPress={onItem} />}
                    ListEmptyComponent={<Text className="text-ink-3 text-center mt-16 text-[16px]">{t('search')}…</Text>} />
            )}
            {cart.count > 0 ? (
                <View className="absolute left-0 right-0 bottom-0 p-4">
                    <Pressable onPress={onViewCart} className="bg-brand rounded-2xl flex-row items-center px-5 h-16 active:opacity-90" style={{ elevation: 6 }}>
                        <View className="w-8 h-8 rounded-lg bg-white/25 items-center justify-center"><Text className="text-white font-extrabold">{cart.count}</Text></View>
                        <Text className="text-white font-extrabold text-[17px] ml-3 flex-1">{t('view_cart')}</Text>
                        <Money value={cart.subtotal} bold className="text-white font-extrabold text-[18px]" />
                    </Pressable>
                </View>
            ) : null}
        </View>
    );
}

function CatCard({ label, Icon, iconColor, active, onPress, big, full }) {
    return (
        <Pressable onPress={onPress} style={full ? { width: '100%', height: 76 } : { minWidth: 100, height: big ? 88 : 82 }}
            className={`rounded-2xl items-center justify-center px-1.5 active:opacity-80 ${active ? 'bg-brand' : 'bg-card border border-line'}`}>
            {Icon ? <Icon size={full ? 23 : 26} color={active ? '#fff' : iconColor} strokeWidth={1.8} /> : null}
            <Text numberOfLines={1} className={`${full ? 'text-[11.5px]' : 'text-[12.5px]'} font-extrabold mt-1.5`} style={{ color: active ? '#fff' : COLORS.ink }}>{label}</Text>
        </Pressable>
    );
}
function Pill({ label, active, onPress }) {
    return (
        <Pressable onPress={onPress} className="rounded-full px-4 h-9 items-center justify-center active:opacity-80"
            style={{ backgroundColor: active ? COLORS.brand : COLORS.card, borderWidth: 1, borderColor: active ? COLORS.brand : COLORS.line }}>
            <Text className="font-bold text-[13px]" style={{ color: active ? '#fff' : COLORS.ink }}>{label}</Text>
        </Pressable>
    );
}

const Row = memo(function Row({ item, qty, type, scheme, ar, onPress }) {
    const [bg, fg] = tintFor(item.tint, scheme); const Art = item.art; const badge = badgeOf(item);
    const press = () => onPress(item);
    return (
        <Pressable onPress={press} className={`flex-row items-center bg-card rounded-2xl p-2.5 mb-2.5 active:opacity-80 ${qty ? 'border-2 border-brand' : 'border border-line'}`}>
            <View className="rounded-xl items-center justify-center overflow-hidden" style={{ width: 58, height: 58, backgroundColor: item.image ? COLORS.card : bg }}>
                {item.image
                    ? <Image source={{ uri: item.image }} style={{ width: 58, height: 58 }} resizeMode="cover" />
                    : (Art ? <Art size={30} color={fg} strokeWidth={1.6} /> : null)}
                {qty ? <View className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-brand border-[3px] border-card items-center justify-center"><Text className="text-white text-[12px] font-extrabold">{qty}</Text></View> : null}
            </View>
            <View className="flex-1 ml-3 mr-2">
                <View className="flex-row items-center flex-wrap" style={{ gap: 6 }}>
                    <Text numberOfLines={1} className="text-[15px] font-bold text-ink">{ar && item.name2 ? item.name2 : item.name}</Text>
                    {badge ? <View className="rounded-md px-1.5 py-0.5" style={{ backgroundColor: badge.c }}><Text className="text-white text-[9.5px] font-extrabold">{badge.t}</Text></View> : null}
                </View>
                <View className="flex-row items-baseline mt-1">
                    {item.variations.length ? <Text className="text-[11.5px] text-ink-3 mr-1">From</Text> : null}
                    <Money value={shownPrice(item, type)} bold className="text-[16px] font-extrabold text-ink" />
                </View>
            </View>
            <Pressable onPress={press} className="w-10 h-10 rounded-xl bg-brand items-center justify-center active:opacity-90"><Plus size={20} color="#fff" /></Pressable>
        </Pressable>
    );
});

const GridCard = memo(function GridCard({ item, width, qty, type, scheme, ar, onPress }) {
    const [bg, fg] = tintFor(item.tint, scheme); const Art = item.art; const badge = badgeOf(item);
    const press = () => onPress(item);
    return (
        <Pressable onPress={press} style={{ width }} className={`bg-card rounded-2xl overflow-hidden ${qty ? 'border-2 border-brand' : 'border border-line'} active:opacity-80`}>
            <View className="h-[104px] items-center justify-center overflow-hidden" style={{ backgroundColor: item.image ? COLORS.card : bg }}>
                {item.image
                    ? <Image source={{ uri: item.image }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                    : (Art ? <Art size={48} color={fg} strokeWidth={1.5} /> : null)}
                {badge ? <View className="absolute top-2.5 left-2.5 rounded-md px-1.5 py-0.5" style={{ backgroundColor: badge.c }}><Text className="text-white text-[10px] font-extrabold">{badge.t}</Text></View> : null}
                {qty ? <View className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-brand items-center justify-center"><Text className="text-white text-[12px] font-extrabold">{qty}</Text></View> : null}
            </View>
            <View className="p-3">
                <Text numberOfLines={2} className="text-[15px] font-bold text-ink" style={{ minHeight: 42 }}>{ar && item.name2 ? item.name2 : item.name}</Text>
                <View className="flex-row items-center mt-1.5">
                    <Money value={shownPrice(item, type)} bold numberOfLines={1} className="flex-1 text-[16px] font-extrabold text-ink mr-2" />
                    <View className="w-10 h-10 rounded-xl bg-brand items-center justify-center" style={{ flexShrink: 0 }}><Plus size={22} color="#fff" /></View>
                </View>
            </View>
        </Pressable>
    );
});