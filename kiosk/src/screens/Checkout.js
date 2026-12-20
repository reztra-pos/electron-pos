// Proceed: 1) choose order type (only if >1 enabled)  2) name+phone (only if the outlet enables it) -> place.
import React, { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { ChevronLeft, Utensils, ShoppingBag, User } from 'lucide-react-native';
import { Money, COLORS } from '../ui';
import { C } from '../lib/catalog';
import { t } from '../lib/i18n';

const TYPE_META = {
    dine: { icon: Utensils, label: 'dine_in' },
    take: { icon: ShoppingBag, label: 'take_away' },
};

export default function Checkout({ cart, busy, onBack, onPlace }) {
    const types = C.orderTypes && C.orderTypes.length ? C.orderTypes : ['dine'];
    const askType = types.length > 1;
    const askDetails = !!C.customerDetails;
    const [step, setStep] = useState(askType ? 'type' : 'details');

    // if only one type, make sure it's selected
    useEffect(() => { if (!askType) cart.chooseType(types[0]); }, []);

    const pickType = (tk) => {
        cart.chooseType(tk);
        if (askDetails) setStep('details');
        else { cart.setCustomer({ name: '', phone: '' }); onPlace(); }
    };

    return (
        <View className="flex-1 bg-app">
            <View className="flex-row items-center px-4 h-16 bg-card border-b border-line">
                <Pressable onPress={step === 'details' && askType ? () => setStep('type') : onBack}
                    className="w-11 h-11 rounded-xl bg-app items-center justify-center active:opacity-70">
                    <ChevronLeft size={24} color={COLORS.ink} />
                </Pressable>
                <Text className="text-[20px] font-extrabold text-ink ml-3 flex-1">
                    {step === 'type' ? t('order_type') : t('your_details')}
                </Text>
                <Money value={cart.subtotal} bold className="text-[18px] font-extrabold text-brand" />
            </View>

            {step === 'type' ? (
                <View className="flex-1 items-center justify-center px-8">
                    <View className="flex-row" style={{ gap: 20 }}>
                        {types.map((tk) => {
                            const m = TYPE_META[tk] || TYPE_META.dine;
                            return <TypeBtn key={tk} icon={m.icon} label={t(m.label)} isDefault={tk === C.defaultType} onPress={() => pickType(tk)} />;
                        })}
                    </View>
                </View>
            ) : (
                <Details cart={cart} busy={busy} onPlace={onPlace} />
            )}
        </View>
    );
}

function TypeBtn({ icon: Icon, label, isDefault, onPress }) {
    return (
        <Pressable onPress={onPress}
            className="bg-card rounded-3xl items-center justify-center active:opacity-80"
            style={{ width: 240, height: 240, borderWidth: 2, borderColor: isDefault ? COLORS.brand : COLORS.line }}>
            <View className="w-24 h-24 rounded-full items-center justify-center mb-4" style={{ backgroundColor: '#EEF2FF' }}>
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
        cart.setCustomer(withCustomer ? { name, phone } : { name: '', phone: '' });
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