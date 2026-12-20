// Welcome / language screen. Phone = split-diagonal (purple top / white bottom).
// Tablet (landscape) = left purple slab + right language panel. Uses the outlet logo if available.
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View, Text, Image, useWindowDimensions } from 'react-native';
import Svg, { Polygon, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Sun, Moon, UtensilsCrossed, Phone, Mail, MapPin } from 'lucide-react-native';
import { COLORS, useLayout, useTheme } from '../ui';
import { setLang } from '../lib/i18n';
import { C } from '../lib/catalog';
import { APP_VERSION } from '../lib/config';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function useClock() {
    const [now, setNow] = useState(new Date());
    useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
    let h = now.getHours(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
    return { time: `${h}:${String(now.getMinutes()).padStart(2, '0')}`, ampm: ap, date: `${DAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}` };
}
const G1 = '#5B3FD1', G2 = '#8B74F0';

function ThemeToggle({ onPurple }) {
    const { scheme, setMode } = useTheme();
    return (
        <Pressable onPress={() => setMode(scheme === 'dark' ? 'light' : 'dark')}
            className="flex-row items-center rounded-full px-3 h-8"
            style={{ backgroundColor: onPurple ? 'rgba(255,255,255,0.18)' : COLORS.card, borderWidth: onPurple ? 0 : 1, borderColor: COLORS.line }}>
            {scheme === 'dark' ? <Moon size={14} color={onPurple ? '#fff' : COLORS.ink} /> : <Sun size={14} color={onPurple ? '#fff' : COLORS.ink} />}
            <Text className="text-[12.5px] font-bold ml-1.5" style={{ color: onPurple ? '#fff' : COLORS.ink }}>{scheme === 'dark' ? 'Dark' : 'Light'}</Text>
        </Pressable>
    );
}

function Contact({ o, color, column }) {
    const row = (icon, txt) => txt ? (
        <View className="flex-row items-center" style={{ gap: 8 }}>{icon}<Text style={{ color }} className="text-[13.5px] font-semibold">{txt}</Text></View>
    ) : null;
    return (
        <View style={{ gap: column ? 12 : 8 }} className={column ? '' : 'items-center'}>
            {row(<MapPin size={15} color={color} />, o.address)}
            {column ? null : null}
            {column ? row(<Phone size={15} color={color} />, o.phone) : (
                <View className="flex-row flex-wrap justify-center" style={{ gap: 16 }}>
                    {row(<Phone size={15} color={color} />, o.phone)}
                    {row(<Mail size={15} color={color} />, o.email)}
                </View>
            )}
            {column ? row(<Mail size={15} color={color} />, o.email) : null}
        </View>
    );
}

export default function Welcome({ outlet = {}, onPick }) {
    const { isTablet } = useLayout();
    const { width, height } = useWindowDimensions();
    const { time, ampm, date } = useClock();
    const [logoBad, setLogoBad] = useState(false);
    const o = { ...C.outlet, ...outlet };
    const firm = o.firm || o.name || 'Reztra';
    const showLogo = !!o.logo && !logoBad;
    const choose = (lang) => { setLang(lang); onPick(lang); };
    const Logo = ({ size }) => (
        <View className="rounded-2xl bg-white items-center justify-center overflow-hidden" style={{ width: size, height: size }}>
            {showLogo ? <Image source={{ uri: o.logo }} onError={() => setLogoBad(true)} style={{ width: size - 16, height: size - 16, resizeMode: 'contain' }} /> : <UtensilsCrossed size={size * 0.46} color={G1} />}
        </View>
    );

    // ---------- TABLET (landscape): left purple slab + right language panel ----------
    if (isTablet) {
        const LW = Math.round(width * 0.56), SL = 130;
        return (
            <View className="flex-1 flex-row" style={{ backgroundColor: COLORS.app }}>
                <Svg width={LW} height={height} style={{ position: 'absolute', top: 0, left: 0 }}>
                    <Defs><LinearGradient id="g" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={G1} /><Stop offset="1" stopColor={G2} /></LinearGradient></Defs>
                    <Polygon points={`0,0 ${LW},0 ${LW - SL},${height} 0,${height}`} fill="url(#g)" />
                </Svg>
                <View style={{ width: LW, padding: 64 }}>
                    <Logo size={92} />
                    <Text className="text-white font-extrabold mt-5" style={{ fontSize: 38 }} numberOfLines={2}>{firm}</Text>
                    <View className="flex-row items-center mt-2.5"><View className="w-2.5 h-2.5 rounded-full mr-2" style={{ backgroundColor: '#9BE7BE' }} /><Text className="font-bold text-[17px]" style={{ color: '#E7E0FF' }}>Online · Ready to order</Text></View>
                    <View className="flex-row items-end mt-8"><Text className="text-white font-extrabold" style={{ fontSize: 104, lineHeight: 108 }}>{time}</Text><Text className="text-white font-extrabold mb-4 ml-2" style={{ fontSize: 42 }}>{ampm}</Text></View>
                    <Text className="font-bold text-[19px]" style={{ color: 'rgba(255,255,255,0.9)' }}>{date}</Text>
                    <View className="flex-1" />
                    <Contact o={o} color="rgba(255,255,255,0.92)" column />
                </View>
                <View className="flex-1 px-16 justify-center">
                    <View className="absolute right-10 top-8"><ThemeToggle /></View>
                    <Text className="font-extrabold text-ink" style={{ fontSize: 30 }}>Welcome</Text>
                    <Text className="text-ink-2 text-[16px] mt-1.5 mb-8">Choose your language · <Text className="font-semibold">اختر لغتك</Text></Text>
                    <Pressable onPress={() => choose('ar')} className="h-[70px] rounded-2xl bg-brand items-center justify-center active:opacity-90"><Text className="text-white font-extrabold text-[22px]">ابدأ · العربية</Text></Pressable>
                    <Pressable onPress={() => choose('en')} className="h-[70px] rounded-2xl border-2 border-brand items-center justify-center mt-4 active:opacity-80"><Text className="text-brand font-extrabold text-[22px]">Start · English</Text></Pressable>
                    <Text className="text-ink-3 text-[13px] text-center mt-9">Powered by Reztra · Kiosk v{APP_VERSION}</Text>
                </View>
            </View>
        );
    }

    // ---------- PHONE: split-diagonal ----------
    const HEAD = Math.max(360, Math.round(height * 0.46));
    return (
        <View className="flex-1" style={{ backgroundColor: COLORS.card }}>
            <Svg width={width} height={HEAD} style={{ position: 'absolute', top: 0, left: 0 }}>
                <Defs><LinearGradient id="g" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={G1} /><Stop offset="1" stopColor={G2} /></LinearGradient></Defs>
                <Polygon points={`0,0 ${width},0 ${width},${HEAD * 0.82} 0,${HEAD}`} fill="url(#g)" />
            </Svg>
            <View className="absolute right-5 top-4 z-10"><ThemeToggle onPurple /></View>
            <View style={{ height: HEAD, paddingTop: 54, paddingHorizontal: 30 }}>
                <Logo size={64} />
                <Text className="text-[26px] font-extrabold text-white mt-4" numberOfLines={2}>{firm}</Text>
                <View className="flex-row items-center mt-2"><View className="w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: '#9BE7BE' }} /><Text className="text-[13px] font-bold" style={{ color: '#E7E0FF' }}>Online · Ready to order</Text></View>
                <View className="flex-row items-end mt-5"><Text className="text-white font-extrabold" style={{ fontSize: 60, lineHeight: 64 }}>{time}</Text><Text className="text-white font-extrabold mb-2 ml-1" style={{ fontSize: 26 }}>{ampm}</Text></View>
                <Text className="text-[14px] font-bold mt-0.5" style={{ color: 'rgba(255,255,255,0.9)' }}>{date}</Text>
            </View>
            <View className="flex-1 px-8 pt-6 pb-7">
                <Contact o={o} color={COLORS.ink2} />
                <View className="flex-1" />
                <Pressable onPress={() => choose('ar')} className="w-full h-16 rounded-2xl bg-brand items-center justify-center active:opacity-90"><Text className="text-white text-[20px] font-extrabold">ابدأ · العربية</Text></Pressable>
                <Pressable onPress={() => choose('en')} className="w-full h-16 rounded-2xl border-2 border-brand items-center justify-center mt-3 active:opacity-80"><Text className="text-brand text-[20px] font-extrabold">Start · English</Text></Pressable>
                <Text className="text-ink-3 text-[11.5px] text-center mt-4">Powered by Reztra · Kiosk v{APP_VERSION}</Text>
            </View>
        </View>
    );
}