// Success: big order code to show at the counter. Auto-returns to welcome after a short time.
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { CheckCircle2 } from 'lucide-react-native';
import { COLORS } from '../ui';
import { t } from '../lib/i18n';

export default function OrderCode({ code, onDone, autoSeconds = 20 }) {
    const [left, setLeft] = useState(autoSeconds);
    useEffect(() => {
        const id = setInterval(() => setLeft((s) => (s <= 1 ? (clearInterval(id), onDone(), 0) : s - 1)), 1000);
        return () => clearInterval(id);
    }, [onDone]);

    return (
        <View className="flex-1 bg-brand items-center justify-center px-8">
            <CheckCircle2 size={88} color="#fff" />
            <Text className="text-white text-[30px] font-extrabold mt-5">{t('order_placed')}</Text>
            <Text className="text-white/85 text-[17px] mt-2 text-center">{t('show_code')}</Text>

            <View className="bg-white rounded-3xl px-14 py-8 mt-8 items-center" style={{ elevation: 6 }}>
                <Text className="text-ink-2 text-[15px] font-bold uppercase tracking-widest">{t('your_code')}</Text>
                <Text className="text-[72px] font-extrabold leading-tight" style={{ color: COLORS.brand }}>{code}</Text>
            </View>

            <Pressable onPress={onDone} className="mt-10 bg-white/15 rounded-2xl px-8 h-14 items-center justify-center active:opacity-80">
                <Text className="text-white font-extrabold text-[17px]">{t('new_order')} ({left})</Text>
            </Pressable>
        </View>
    );
}
