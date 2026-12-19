// Success: big order code to show at the counter. Auto-returns to welcome after 10s.
// Phone = vertical; tablet (landscape) = horizontal card.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { CheckCircle2 } from 'lucide-react-native';
import { COLORS, useLayout } from '../ui';
import { t } from '../lib/i18n';

export default function OrderCode({ code, onDone, meta = {}, autoSeconds = 10 }) {
    const { isTablet } = useLayout();
    const [left, setLeft] = useState(autoSeconds);
    useEffect(() => {
        const id = setInterval(() => setLeft((s) => (s <= 1 ? (clearInterval(id), onDone(), 0) : s - 1)), 1000);
        return () => clearInterval(id);
    }, [onDone]);

    const Returning = (
        <View className="flex-row items-center justify-center mt-4" style={{ gap: 8 }}>
            <ActivityIndicator size="small" color={COLORS.ink3} />
            <Text className="text-ink-3 font-semibold text-[14px]">{t('returning_in') || 'Returning to start in'} {left}s…</Text>
        </View>
    );
    const metaRow = (meta.type || meta.items || meta.total) ? (
        <View className="flex-row items-center mt-4" style={{ gap: 14 }}>
            {meta.type ? <Text className="text-ink-2 font-bold text-[15px]">{meta.type}</Text> : null}
            {meta.items ? <><Text className="text-ink-3">·</Text><Text className="text-ink-2 font-bold text-[15px]">{meta.items}</Text></> : null}
            {meta.total ? <><Text className="text-ink-3">·</Text><Text className="text-ink-2 font-bold text-[15px]">{meta.total}</Text></> : null}
        </View>
    ) : null;

    const CodeBox = ({ big }) => (
        <View className="bg-brand rounded-3xl items-center" style={{ paddingVertical: big ? 22 : 18, paddingHorizontal: big ? 44 : 36 }}>
            <Text className="text-[14px] font-extrabold uppercase" style={{ color: '#EAE4FF', letterSpacing: 2 }}>{t('your_code') || 'Order number'}</Text>
            <Text className="text-white font-extrabold" style={{ fontSize: big ? 66 : 56, letterSpacing: 3, lineHeight: big ? 72 : 62 }}>{code}</Text>
        </View>
    );

    if (isTablet) {
        return (
            <View className="flex-1 bg-app items-center justify-center p-10">
                <View className="bg-card border border-line rounded-[34px] flex-row items-center" style={{ padding: 54, gap: 48, maxWidth: 760 }}>
                    <View className="w-28 h-28 rounded-full items-center justify-center" style={{ backgroundColor: COLORS.okBg }}>
                        <CheckCircle2 size={64} color={COLORS.ok} />
                    </View>
                    <View style={{ flexShrink: 1 }}>
                        <Text className="text-[30px] font-extrabold text-ink">{t('order_placed')}</Text>
                        <Text className="text-ink-2 text-[16px] mt-1.5">{t('show_code')}</Text>
                        <View className="mt-5 self-start"><CodeBox big /></View>
                        {metaRow}
                        <Pressable onPress={onDone} className="h-16 rounded-2xl bg-brand items-center justify-center mt-6 active:opacity-90">
                            <Text className="text-white font-extrabold text-[19px]">{t('new_order')}</Text>
                        </Pressable>
                        {Returning}
                    </View>
                </View>
            </View>
        );
    }

    return (
        <View className="flex-1 bg-app items-center justify-center px-8">
            <View className="w-24 h-24 rounded-full items-center justify-center mb-5" style={{ backgroundColor: COLORS.okBg }}>
                <CheckCircle2 size={56} color={COLORS.ok} />
            </View>
            <Text className="text-ink text-[26px] font-extrabold">{t('order_placed')}</Text>
            <Text className="text-ink-2 text-[15px] mt-2 text-center">{t('show_code')}</Text>
            <View className="mt-7"><CodeBox /></View>
            {metaRow}
            <Pressable onPress={onDone} className="mt-8 w-full max-w-[420px] h-16 rounded-2xl bg-brand items-center justify-center active:opacity-90">
                <Text className="text-white font-extrabold text-[18px]">{t('new_order')}</Text>
            </Pressable>
            {Returning}
        </View>
    );
}