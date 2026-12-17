// First run: paste the KIOSK device key from the web app (Settings -> POS Devices -> Kiosk tab).
import React, { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import Clipboard from '../lib/clipboard';
import { KeyRound, ClipboardPaste, Monitor, Store, ShieldAlert, CheckCircle2 } from 'lucide-react-native';
import { Btn, COLORS } from '../ui';
import { activate, previewKey } from '../lib/api';

export default function Activate({ onActivated, notice = '' }) {
    const [key, setKey] = useState('');
    const [info, setInfo] = useState(null);
    const [busy, setBusy] = useState(null);
    const [err, setErr] = useState('');

    const check = async (k = key) => {
        setErr(''); setInfo(null);
        if (!k.trim()) return;
        setBusy('check');
        try { setInfo(await previewKey(k)); } catch (e) { setErr(e.message); } finally { setBusy(null); }
    };
    const paste = async () => { const x = await Clipboard.getString(); setKey(x || ''); if (x) check(x); };
    const go = async () => {
        setBusy('go'); setErr('');
        try { onActivated(await activate(key, {})); }
        catch (e) { setErr(e.message); setBusy(null); }
    };

    return (
        <ScrollView className="flex-1 bg-app" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }} keyboardShouldPersistTaps="handled">
            <View className="w-full bg-card rounded-3xl border border-line p-6" style={{ maxWidth: 560, elevation: 2 }}>
                <View className="flex-row items-center mb-1">
                    <View className="w-12 h-12 rounded-xl bg-brand items-center justify-center mr-3"><KeyRound size={24} color="#fff" /></View>
                    <View className="flex-1">
                        <Text className="text-[22px] font-extrabold text-ink">Activate this Kiosk</Text>
                        <Text className="text-[13.5px] text-ink-2">Connect to your outlet with a Kiosk device key.</Text>
                    </View>
                </View>
                {notice ? <View className="flex-row items-start bg-danger-bg rounded-xl p-3 mt-3"><ShieldAlert size={18} color={COLORS.danger} /><Text className="text-danger font-semibold ml-2 flex-1">{notice}</Text></View> : null}
                <Text className="text-ink-2 text-[13.5px] mt-4 leading-6">1. In the web app open Settings → POS Devices → Kiosk and copy the device key.{'\n'}2. Paste it below, check, then Activate.</Text>
                <Text className="text-[12.5px] font-bold text-ink-2 mt-4 mb-1.5">Kiosk device key</Text>
                <TextInput value={key} onChangeText={(x) => { setKey(x); setInfo(null); }} multiline placeholder="RZT1.xxxxxxxx…" placeholderTextColor={COLORS.ink3}
                    autoCapitalize="none" autoCorrect={false} className="min-h-[110px] rounded-xl border border-line p-3 text-[13px] text-ink" style={{ fontFamily: 'monospace', textAlignVertical: 'top' }} />
                <View className="flex-row mt-3" style={{ gap: 8 }}>
                    <Btn label="Paste" icon={ClipboardPaste} onPress={paste} />
                    <Btn label={info ? 'Activate' : 'Check key'} variant="primary" className="flex-1" busy={!!busy} disabled={!key.trim()} onPress={info ? go : () => check()} />
                </View>
                {err ? <Text className="text-danger font-semibold mt-3">{err}</Text> : null}
                {info ? (
                    <View className="mt-4 border border-line rounded-xl overflow-hidden">
                        <InfoRow icon={Monitor} label="Device" value={info.device_name || info.device_id} />
                        <InfoRow icon={Store} label="Outlet" value={info.outlet_name || (info.outlet_id ? `#${info.outlet_id}` : '—')} />
                        <View className="flex-row items-center px-3 py-2.5"><CheckCircle2 size={16} color={COLORS.ok} /><Text className="text-ok font-semibold ml-2">{info.checked ? 'Key checked with the server' : 'Key is valid'}</Text></View>
                    </View>
                ) : null}
            </View>
        </ScrollView>
    );
}

function InfoRow({ icon: Icon, label, value }) {
    return (
        <View className="flex-row items-center px-3 py-2.5 border-b border-line">
            <Icon size={16} color={COLORS.ink2} /><Text className="text-ink-2 w-28 ml-2">{label}</Text><Text className="font-bold text-ink flex-1">{value}</Text>
        </View>
    );
}
