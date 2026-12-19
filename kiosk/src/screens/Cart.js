// Cart review. Phone = stacked table; tablet (landscape) = item table left + summary panel right.
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ChevronLeft, Trash2, ShoppingCart } from 'lucide-react-native';
import { Money, Stepper, COLORS, useLayout } from '../ui';
import { freeInfo } from '../lib/order';
import { t, getLang } from '../lib/i18n';

const COLS = { ar: () => getLang() === 'ar' };
const L = { item: () => (getLang() === 'ar' ? 'الصنف' : 'Item'), price: () => (getLang() === 'ar' ? 'السعر' : 'Price'), total: () => (getLang() === 'ar' ? 'الإجمالي' : 'Total') };

function FreeRow({ free, ar, tablet }) {
    return (
        <View className={`flex-row items-center px-3 ${tablet ? 'py-3' : 'py-2.5'} border-t border-line`} style={{ backgroundColor: COLORS.okBg }}>
            <View className="flex-1 pr-1">
                <View className="flex-row items-center">
                    <Text className="text-[14px] font-bold" style={{ color: COLORS.ok }} numberOfLines={1}>{ar && free.name2 ? free.name2 : free.name}</Text>
                    <View className="ml-2 rounded px-1.5 py-0.5" style={{ backgroundColor: '#16A34A' }}><Text className="text-white text-[9.5px] font-extrabold">{t('free')}</Text></View>
                </View>
                {free.note ? <Text className="text-[11.5px] text-ink-3" numberOfLines={1}>{free.note}</Text> : null}
            </View>
            <Text className="w-16 text-right text-[13px] text-ink-3 font-semibold">0.00</Text>
            <Text className={`${tablet ? 'w-[150px]' : 'w-[108px]'} text-center text-[14px] font-bold text-ink-2`}>{free.qty}</Text>
            <Text className="w-20 text-right text-[15px] font-extrabold" style={{ color: COLORS.ok }}>0.00</Text>
            <View className="w-7" />
        </View>
    );
}

function Lines({ cart, ar, tablet }) {
    return cart.lines.map((l, idx) => {
        const free = freeInfo(l.item, l.qty);
        const name = ar && l.item.name2 ? l.item.name2 : l.item.name;
        const mods = l.modifiers.map((id) => l.item.modifiers.find((m) => m.id === id)?.name).filter(Boolean);
        return (
            <View key={l.key}>
                <View className={`flex-row items-center px-3 py-3 ${idx > 0 ? 'border-t border-line' : ''}`}>
                    <View className="flex-1 pr-1">
                        <Text className="text-[15px] font-bold text-ink" numberOfLines={2}>{name}</Text>
                        {mods.length ? <Text className="text-[12px] text-ink-3" numberOfLines={1}>+ {mods.join(', ')}</Text> : null}
                    </View>
                    <Text className="w-16 text-right text-[13px] text-ink-2 font-semibold">{l.price.toFixed(2)}</Text>
                    <View className={`${tablet ? 'w-[150px]' : 'w-[108px]'} items-center`}><Stepper value={l.qty} onChange={(q) => cart.setQty(l.key, q)} min={0} /></View>
                    <Money value={l.price * l.qty} bold className="w-20 text-right text-[15px] font-extrabold text-ink" />
                    <Pressable onPress={() => cart.remove(l.key)} className="w-7 items-end active:opacity-60"><Trash2 size={17} color={COLORS.danger} /></Pressable>
                </View>
                {free ? <FreeRow free={free} ar={ar} tablet={tablet} /> : null}
            </View>
        );
    });
}

function Header({ cart, onBack }) {
    return (
        <View className="flex-row items-center px-4 h-16 bg-card border-b border-line">
            <Pressable onPress={onBack} className="w-11 h-11 rounded-xl bg-app items-center justify-center active:opacity-70"><ChevronLeft size={24} color={COLORS.ink} /></Pressable>
            <Text className="text-[20px] font-extrabold text-ink ml-3 flex-1">{t('your_order')}</Text>
            <Text className="text-ink-2 font-bold">{cart.count} {t('items')}</Text>
        </View>
    );
}

function Empty() {
    return (
        <View className="flex-1 items-center justify-center">
            <ShoppingCart size={56} color={COLORS.ink3} />
            <Text className="text-ink-3 text-[17px] mt-3">{t('empty_cart')}</Text>
        </View>
    );
}

function ColHeader({ tablet }) {
    return (
        <View className="flex-row items-center px-3 pb-2">
            <Text className="flex-1 text-[12px] font-extrabold text-ink-3 uppercase">{L.item()}</Text>
            <Text className="w-16 text-right text-[12px] font-extrabold text-ink-3 uppercase">{L.price()}</Text>
            <Text className={`${tablet ? 'w-[150px]' : 'w-[108px]'} text-center text-[12px] font-extrabold text-ink-3 uppercase`}>{t('qty')}</Text>
            <Text className="w-20 text-right text-[12px] font-extrabold text-ink-3 uppercase">{L.total()}</Text>
            <View className="w-7" />
        </View>
    );
}

export default function Cart({ cart, onBack, onProceed }) {
    const { isTablet } = useLayout();
    const ar = getLang() === 'ar';

    if (isTablet) {
        return (
            <View className="flex-1 bg-app">
                <Header cart={cart} onBack={onBack} />
                {cart.lines.length === 0 ? <Empty /> : (
                    <View className="flex-1 flex-row p-6" style={{ gap: 20 }}>
                        <View className="flex-1 bg-card rounded-2xl border border-line overflow-hidden">
                            <View className="px-2 pt-4"><ColHeader tablet /></View>
                            <ScrollView><Lines cart={cart} ar={ar} tablet /></ScrollView>
                        </View>
                        <View className="w-[330px] bg-card rounded-2xl border border-line p-6">
                            <Text className="text-[18px] font-extrabold text-ink mb-4">{t('summary') || 'Summary'}</Text>
                            <View className="flex-row justify-between mb-3"><Text className="text-ink-2 font-semibold">{t('items')}</Text><Text className="text-ink-2 font-semibold">{cart.count}</Text></View>
                            <View className="h-px bg-line my-3" />
                            <View className="flex-row justify-between items-baseline">
                                <Text className="text-[18px] font-extrabold text-ink">{t('total')}</Text>
                                <Money value={cart.subtotal} bold className="text-[28px] font-extrabold text-brand" />
                            </View>
                            <View className="flex-1" />
                            <Pressable onPress={onProceed} className="h-16 rounded-2xl bg-brand items-center justify-center mt-6 active:opacity-90"><Text className="text-white font-extrabold text-[18px]">{t('proceed')}</Text></Pressable>
                        </View>
                    </View>
                )}
            </View>
        );
    }

    // phone
    return (
        <View className="flex-1 bg-app">
            <Header cart={cart} onBack={onBack} />
            {cart.lines.length === 0 ? <Empty /> : (
                <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 170 }}>
                    <ColHeader />
                    <View className="bg-card rounded-2xl border border-line overflow-hidden"><Lines cart={cart} ar={ar} /></View>
                </ScrollView>
            )}
            {cart.lines.length > 0 ? (
                <View className="absolute left-0 right-0 bottom-0 bg-card border-t border-line p-4">
                    <View className="flex-row items-center mb-3"><Text className="text-[18px] font-extrabold text-ink flex-1">{t('total')}</Text><Money value={cart.subtotal} bold className="text-[24px] font-extrabold text-brand" /></View>
                    <Pressable onPress={onProceed} className="h-16 rounded-2xl bg-brand items-center justify-center active:opacity-90"><Text className="text-white font-extrabold text-[18px]">{t('proceed')}</Text></Pressable>
                </View>
            ) : null}
        </View>
    );
}