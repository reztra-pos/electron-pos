// Welcome / language screen: outlet info in the background, centred language choice, Reztra footer.
import React from 'react';
import { ImageBackground, Pressable, Text, View } from 'react-native';
import { UtensilsCrossed, MapPin, Phone } from 'lucide-react-native';
import { COLORS } from '../ui';
import { t, setLang } from '../lib/i18n';
import { C } from '../lib/catalog';

export default function Welcome({ outlet = {}, onPick }) {
    const name = outlet.name || C.outlet?.name || 'Reztra';
    const addr = outlet.address || C.settings?.outlet?.address || '';
    const phone = outlet.phone || C.settings?.outlet?.phone || '';
    const logo = outlet.logo || C.settings?.logo || null;

    const choose = (lang) => { setLang(lang); onPick(lang); };

    return (
        <View className="flex-1 bg-brand">
            {/* background wash */}
            <View className="absolute inset-0 bg-brand" />
            <View className="absolute inset-0" style={{ backgroundColor: '#000', opacity: 0.18 }} />

            <View className="flex-1 items-center justify-center px-8">
                {/* outlet identity */}
                <View className="items-center mb-10">
                    <View className="w-28 h-28 rounded-3xl bg-white/15 items-center justify-center mb-5">
                        <UtensilsCrossed size={56} color="#fff" />
                    </View>
                    <Text className="text-white text-[40px] font-extrabold text-center">{name}</Text>
                    {addr ? (
                        <View className="flex-row items-center mt-2">
                            <MapPin size={16} color="#ffffffcc" />
                            <Text className="text-white/80 text-[15px] ml-1.5">{addr}</Text>
                        </View>
                    ) : null}
                    {phone ? (
                        <View className="flex-row items-center mt-1">
                            <Phone size={16} color="#ffffffcc" />
                            <Text className="text-white/80 text-[15px] ml-1.5">{phone}</Text>
                        </View>
                    ) : null}
                </View>

                <Text className="text-white/90 text-[22px] font-bold mb-6">{t('choose_language')}</Text>
                <View className="flex-row" style={{ gap: 20 }}>
                    <LangBtn label="English" sub="Start order" onPress={() => choose('en')} />
                    <LangBtn label="العربية" sub="ابدأ الطلب" onPress={() => choose('ar')} />
                </View>
            </View>

            <View className="items-center pb-7">
                <Text className="text-white/70 text-[13px] font-semibold tracking-wide">{t('powered_by')}</Text>
            </View>
        </View>
    );
}

function LangBtn({ label, sub, onPress }) {
    return (
        <Pressable onPress={onPress} accessibilityRole="button"
            className="bg-white rounded-3xl px-10 py-8 items-center active:opacity-80" style={{ minWidth: 220, elevation: 4 }}>
            <Text className="text-[30px] font-extrabold" style={{ color: COLORS.brand }}>{label}</Text>
            <Text className="text-[15px] font-semibold mt-1" style={{ color: COLORS.ink2 }}>{sub}</Text>
        </Pressable>
    );
}
