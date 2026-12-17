// Welcome / language screen — split-diagonal design:
//  TOP (brand purple, diagonal cut): logo, firm name, Online, live time + date.
//  BOTTOM (card/white): outlet address · phone · email, then language buttons. No login.
import React, { useEffect, useState } from 'react';
import { Pressable, View, Text, Image, useWindowDimensions } from 'react-native';
import Svg, { Polygon, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Sun, Moon, UtensilsCrossed, Phone, Mail, MapPin } from 'lucide-react-native';
import { COLORS, useTheme } from '../ui';
import { setLang } from '../lib/i18n';
import { C } from '../lib/catalog';
import { APP_VERSION } from '../lib/config';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function useClock() {
    const [now, setNow] = useState(new Date());
    useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
    let h = now.getHours(); const ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
    return {
        time: `${h}:${String(now.getMinutes()).padStart(2, '0')}`, ampm: ap,
        date: `${DAYS[now.getDay()]}, ${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`,
    };
}

export default function Welcome({ outlet = {}, onPick }) {
    const { width, height } = useWindowDimensions();
    const { scheme, setMode } = useTheme();
    const { time, ampm, date } = useClock();
    const [logoBad, setLogoBad] = useState(false);
    const o = { ...C.outlet, ...outlet };
    const firm = o.firm || o.name || 'Reztra';
    const showLogo = !!o.logo && !logoBad;
    const choose = (lang) => { setLang(lang); onPick(lang); };

    const HEAD = Math.max(360, Math.round(height * 0.46));  // purple area height
    const G1 = '#5B3FD1', G2 = '#8B74F0';                    // brand gradient (banner stays purple in both themes)

    return (
        <View className="flex-1" style={{ backgroundColor: COLORS.card }}>
            {/* diagonal purple banner */}
            <Svg width={width} height={HEAD} style={{ position: 'absolute', top: 0, left: 0 }}>
                <Defs>
                    <LinearGradient id="g" x1="0" y1="0" x2="1" y2="1">
                        <Stop offset="0" stopColor={G1} /><Stop offset="1" stopColor={G2} />
                    </LinearGradient>
                </Defs>
                <Polygon points={`0,0 ${width},0 ${width},${HEAD * 0.82} 0,${HEAD}`} fill="url(#g)" />
            </Svg>

            {/* theme toggle */}
            <Pressable onPress={() => setMode(scheme === 'dark' ? 'light' : 'dark')}
                className="absolute right-5 top-4 z-10 flex-row items-center rounded-full px-3 h-8"
                style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}>
                {scheme === 'dark' ? <Moon size={14} color="#fff" /> : <Sun size={14} color="#fff" />}
                <Text className="text-[12.5px] font-bold text-white ml-1.5">{scheme === 'dark' ? 'Dark' : 'Light'}</Text>
            </Pressable>

            {/* header content (over purple) */}
            <View style={{ height: HEAD, paddingTop: 54, paddingHorizontal: 30 }}>
                <View className="rounded-2xl bg-white items-center justify-center" style={{ width: 64, height: 64, padding: 8 }}>
                    {showLogo
                        ? <Image source={{ uri: o.logo }} onError={() => setLogoBad(true)} style={{ width: 48, height: 48, resizeMode: 'contain' }} />
                        : <UtensilsCrossed size={30} color={G1} />}
                </View>
                <Text className="text-[26px] font-extrabold text-white mt-4" numberOfLines={2}>{firm}</Text>
                <View className="flex-row items-center mt-2">
                    <View className="w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: '#9BE7BE' }} />
                    <Text className="text-[13px] font-bold" style={{ color: '#E7E0FF' }}>Online · Ready to order</Text>
                </View>
                <View className="flex-row items-end mt-5">
                    <Text className="text-white font-extrabold" style={{ fontSize: 60, letterSpacing: 1, lineHeight: 64 }}>{time}</Text>
                    <Text className="text-white font-extrabold mb-2 ml-1" style={{ fontSize: 26 }}>{ampm}</Text>
                </View>
                <Text className="text-[14px] font-bold mt-0.5" style={{ color: 'rgba(255,255,255,0.9)' }}>{date}</Text>
            </View>

            {/* bottom (white/card): contact + buttons */}
            <View className="flex-1 px-8 pt-6 pb-7">
                <View className="items-center" style={{ gap: 8 }}>
                    {o.address ? (
                        <View className="flex-row items-center"><MapPin size={14} color={COLORS.ink3} /><Text className="text-ink-2 text-[13.5px] ml-1.5 text-center" numberOfLines={2}>{o.address}</Text></View>
                    ) : null}
                    <View className="flex-row items-center flex-wrap justify-center" style={{ gap: 16 }}>
                        {o.phone ? <View className="flex-row items-center"><Phone size={14} color={COLORS.ink3} /><Text className="text-ink-2 text-[13.5px] ml-1.5">{o.phone}</Text></View> : null}
                        {o.email ? <View className="flex-row items-center"><Mail size={14} color={COLORS.ink3} /><Text className="text-ink-2 text-[13.5px] ml-1.5">{o.email}</Text></View> : null}
                    </View>
                </View>

                <View className="flex-1" />

                <Pressable onPress={() => choose('en')} className="w-full h-16 rounded-2xl bg-brand items-center justify-center active:opacity-90">
                    <Text className="text-white text-[20px] font-extrabold">Start · English</Text>
                </Pressable>
                <Pressable onPress={() => choose('ar')} className="w-full h-16 rounded-2xl border-2 border-brand items-center justify-center mt-3 active:opacity-80">
                    <Text className="text-brand text-[20px] font-extrabold">ابدأ · العربية</Text>
                </Pressable>
                <Text className="text-ink-3 text-[11.5px] text-center mt-4">Powered by Reztra · Kiosk v{APP_VERSION}</Text>
            </View>
        </View>
    );
}