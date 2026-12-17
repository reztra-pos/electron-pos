// Proceed: 1) choose Dine In / Take Away  2) optional name + phone (or walk-in)  -> place order.
import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { ChevronLeft, Utensils, ShoppingBag, User } from 'lucide-react-native';
import { Money, COLORS } from '../ui';
import { t } from '../lib/i18n';

export default function Checkout({ cart, busy, onBack, onPlace }) {
    const [step, setStep] = useState('type');     // 'type' | 'details'

    const pickType = (tk) => { cart.chooseType(tk); setStep('details'); };

    return (
        <View className="flex-1 bg-app">
            <View className="flex-row items-center px-4 h-16 bg-card border-b border-line">
                <Pressable onPress={step === 'details' ? () => setStep('type') : onBack}
                    className="w-11 h-11 rounded-xl bg-app items-center justify-center active:opacity-70">
                    <ChevronLeft size={24} color={COLORS.ink} />
                </Pressable>
                <Text className="text-[20px] font-extrabold text-ink ml-3 flex-1">
                    {step === 'type' ? t('order_type') : t('your_details')}
                </Text>
                <Money value={cart.subtotal} bold className="text-[18px] font-extrabold text-brand" />
            </View>

            {step === 'type' ? (
                <View className="flex-1 items-center justify-center px-8" style={{ gap: 20 }}>
                    <View className="flex-row" style={{ gap: 20 }}>
                        <TypeBtn icon={Utensils} label={t('dine_in')} onPress={() => pickType('dine')} />
                        <TypeBtn icon={ShoppingBag} label={t('take_away')} onPress={() => pickType('take')} />
                    </View>
                </View>
            ) : (
                <Details cart={cart} busy={busy} onPlace={onPlace} />
            )}
        </View>
    );
}

function TypeBtn({ icon: Icon, label, onPress }) {
    return (
        <Pressable onPress={onPress} className="bg-card rounded-3xl border-2 border-line items-center justify-center active:opacity-80"
            style={{ width: 240, height: 240 }}>
            <View className="w-24 h-24 rounded-full bg-brand/10 items-center justify-center mb-4" style={{ backgroundColor: '#EEF2FF' }}>
                <Icon size={52} color={COLORS.brand} />
            </View>
            <Text className="text-[22px] font-extrabold text-ink">{label}</Text>
        </Pressable>
    );
}

function Details({ cart, busy, onPlace }) {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');

    const place = (withCustomer) => {
        if (withCustomer) cart.setCustomer({ name, phone });
        else cart.setCustomer({ name: '', phone: '' });
        onPlace();
    };

    return (
        <View className="flex-1 px-8 pt-8 items-center">
            <View className="w-full" style={{ maxWidth: 480 }}>
                <View className="flex-row items-center mb-4">
                    <User size={20} color={COLORS.ink2} />
                    <Text className="text-ink-2 text-[15px] font-semibold ml-2">{t('your_details')}</Text>
                </View>
                <TextInput value={name} onChangeText={setName} placeholder={t('name')} placeholderTextColor={COLORS.ink3}
                    className="h-14 bg-card rounded-2xl border border-line px-4 text-[16px] text-ink mb-3" />
                <TextInput value={phone} onChangeText={setPhone} placeholder={t('phone')} placeholderTextColor={COLORS.ink3}
                    keyboardType="phone-pad" className="h-14 bg-card rounded-2xl border border-line px-4 text-[16px] text-ink mb-5" />

                <Pressable onPress={() => place(true)} disabled={busy || (!name && !phone)}
                    className="h-16 rounded-2xl bg-brand items-center justify-center active:opacity-90" style={{ opacity: busy || (!name && !phone) ? 0.5 : 1 }}>
                    <Text className="text-white font-extrabold text-[18px]">{busy ? t('sending') : t('place_order')}</Text>
                </Pressable>
                <Pressable onPress={() => place(false)} disabled={busy} className="h-14 items-center justify-center mt-3 active:opacity-70">
                    <Text className="text-ink-2 font-bold text-[16px]">{t('walk_in')}</Text>
                </Pressable>
            </View>
        </View>
    );
}
