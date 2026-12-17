// Cart review: lines with quantity steppers, promo free note, total, proceed.
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ChevronLeft, Trash2, ShoppingCart } from 'lucide-react-native';
import { Money, Stepper, COLORS } from '../ui';
import { freeQty } from '../lib/order';
import { t, getLang } from '../lib/i18n';

export default function Cart({ cart, onBack, onProceed }) {
    const ar = getLang() === 'ar';
    return (
        <View className="flex-1 bg-app">
            <View className="flex-row items-center px-4 h-16 bg-card border-b border-line">
                <Pressable onPress={onBack} className="w-11 h-11 rounded-xl bg-app items-center justify-center active:opacity-70">
                    <ChevronLeft size={24} color={COLORS.ink} />
                </Pressable>
                <Text className="text-[20px] font-extrabold text-ink ml-3 flex-1">{t('your_order')}</Text>
                <Text className="text-ink-2 font-bold">{cart.count} {t('items')}</Text>
            </View>

            {cart.lines.length === 0 ? (
                <View className="flex-1 items-center justify-center">
                    <ShoppingCart size={56} color={COLORS.ink3} />
                    <Text className="text-ink-3 text-[17px] mt-3">{t('empty_cart')}</Text>
                </View>
            ) : (
                <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 150 }}>
                    {cart.lines.map((l) => {
                        const free = freeQty(l.item, l.qty);
                        const name = ar && l.item.name2 ? l.item.name2 : l.item.name;
                        return (
                            <View key={l.key} className="bg-card rounded-2xl border border-line p-3 mb-3 flex-row items-center">
                                <View className="flex-1 pr-2">
                                    <Text className="text-[16px] font-bold text-ink" numberOfLines={2}>{name}</Text>
                                    {l.modifiers.length ? <Text className="text-[13px] text-ink-3 mt-0.5">+ {l.modifiers.map((id) => l.item.modifiers.find((m) => m.id === id)?.name).filter(Boolean).join(', ')}</Text> : null}
                                    {free > 0 ? <Text className="text-[12.5px] font-extrabold mt-0.5" style={{ color: '#BE185D' }}>{free} {t('free')}</Text> : null}
                                    <Money value={l.price} className="text-[13.5px] text-ink-2 font-semibold mt-0.5" />
                                </View>
                                <Stepper value={l.qty} onChange={(q) => cart.setQty(l.key, q)} min={0} />
                                <View className="w-24 items-end ml-2">
                                    <Money value={l.price * l.qty} bold className="text-[16px] font-extrabold text-ink" />
                                    <Pressable onPress={() => cart.remove(l.key)} className="mt-1 p-1 active:opacity-60">
                                        <Trash2 size={18} color={COLORS.danger} />
                                    </Pressable>
                                </View>
                            </View>
                        );
                    })}
                </ScrollView>
            )}

            {cart.lines.length > 0 ? (
                <View className="absolute left-0 right-0 bottom-0 bg-card border-t border-line p-4">
                    <View className="flex-row items-center mb-3">
                        <Text className="text-[18px] font-extrabold text-ink flex-1">{t('total')}</Text>
                        <Money value={cart.subtotal} bold className="text-[24px] font-extrabold text-brand" />
                    </View>
                    <Pressable onPress={onProceed} className="h-16 rounded-2xl bg-brand items-center justify-center active:opacity-90">
                        <Text className="text-white font-extrabold text-[18px]">{t('proceed')}</Text>
                    </Pressable>
                </View>
            ) : null}
        </View>
    );
}
