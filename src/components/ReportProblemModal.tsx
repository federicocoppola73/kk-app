import React, { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../theme/colors';
import type { SupportedLocale } from '../i18n/locales';
import { translations } from '../i18n/translations';
import { submitReport, type ReportCategory } from '../services/reports';

type Props = { visible: boolean; locale: SupportedLocale; nickname: string; appVersion: string; onClose: () => void };
const categories: ReportCategory[] = ['crash', 'quiz', 'dati', 'punti', 'grafica', 'suggerimento', 'altro'];

export default function ReportProblemModal({ visible, locale, nickname, appVersion, onClose }: Props) {
  const t = translations[locale];
  const [category, setCategory] = useState<ReportCategory>('altro');
  const [description, setDescription] = useState('');
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState<'success' | 'error'>('success');
  const close = () => { setFeedback(''); setDescription(''); setEmail(''); setCategory('altro'); onClose(); };
  const send = async () => {
    if (description.trim().length < 8 || sending) return;
    setSending(true);
    const result = await submitReport({ category, description, email, locale, appVersion, nickname });
    setSending(false);
    if (result === 'sent') { close(); setTimeout(() => Alert.alert(t.reportSentTitle, t.reportSent), 350); }
    else if (result === 'queued') { setFeedback(t.reportQueued); setFeedbackType('success'); }
    else if (result === 'limit') { setFeedback(t.reportLimit); setFeedbackType('error'); }
    else { setFeedback(t.reportNotConfigured); setFeedbackType('error'); }
  };
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
    <View style={s.overlay}><View style={s.sheet}><View style={s.handle} />
      <Text style={s.title}>{t.reportTitle}</Text><Text style={s.muted}>{t.reportDescription}</Text>
      {feedback ? <><Text style={[s.feedback, feedbackType === 'success' ? s.success : s.error]}>{feedback}</Text><Pressable onPress={close} style={s.send}><Text style={s.sendText}>{t.reportClose}</Text></Pressable></> : <>
        <Text style={s.label}>{t.reportCategory}</Text><View style={s.tags}>{categories.map(item => <Pressable key={item} onPress={() => setCategory(item)} style={[s.tag, category === item && s.tagActive]}><Text style={[s.tagText, category === item && s.tagTextActive]}>{t[`reportCat_${item}` as keyof typeof t]}</Text></Pressable>)}</View>
        <Text style={s.label}>{t.reportDetails}</Text><TextInput value={description} onChangeText={setDescription} multiline maxLength={3000} placeholder={t.reportDetailsPlaceholder} placeholderTextColor={colors.muted} style={s.input} textAlignVertical="top" />
        <Text style={s.label}>{t.reportEmail}</Text><TextInput value={email} onChangeText={setEmail} maxLength={200} autoCapitalize="none" keyboardType="email-address" placeholder={t.reportEmailPlaceholder} placeholderTextColor={colors.muted} style={s.email} />
        <Text style={s.note}>{t.reportPrivacyNote}</Text>
        <Pressable disabled={description.trim().length < 8 || sending} onPress={send} style={[s.send, (description.trim().length < 8 || sending) && s.disabled]}>{sending ? <ActivityIndicator color={colors.midnightNavy} /> : <Text style={s.sendText}>{t.reportSend}</Text>}</Pressable>
        <Pressable onPress={close} style={s.cancel}><Text style={s.muted}>{t.reportCancel}</Text></Pressable>
      </>}
    </View></View>
  </Modal>;
}
const s = StyleSheet.create({
 overlay:{flex:1,justifyContent:'flex-end',backgroundColor:'rgba(0,0,0,0.7)'},sheet:{backgroundColor:colors.midnightNavy,borderTopLeftRadius:22,borderTopRightRadius:22,padding:22,paddingBottom:32,borderWidth:1,borderColor:'#294968'},handle:{width:42,height:4,borderRadius:3,backgroundColor:'#55708D',alignSelf:'center',marginBottom:18},title:{color:colors.white,fontSize:21,fontWeight:'900'},muted:{color:colors.muted,fontSize:12,lineHeight:18,marginTop:7},label:{color:colors.gold,fontSize:11,fontWeight:'900',marginTop:15,marginBottom:8},tags:{flexDirection:'row',flexWrap:'wrap',gap:7},tag:{borderWidth:1,borderColor:'#29415D',backgroundColor:colors.surface,borderRadius:9,paddingHorizontal:10,paddingVertical:8},tagActive:{borderColor:colors.electricBlue,backgroundColor:'#142F4D'},tagText:{color:colors.muted,fontSize:11,fontWeight:'700'},tagTextActive:{color:colors.iceBlue},input:{minHeight:105,maxHeight:145,borderWidth:1,borderColor:'#29415D',borderRadius:11,backgroundColor:colors.surface,color:colors.white,padding:12,fontSize:13},email:{minHeight:44,borderWidth:1,borderColor:'#29415D',borderRadius:11,backgroundColor:colors.surface,color:colors.white,paddingHorizontal:12,fontSize:13},note:{color:colors.muted,fontSize:10,lineHeight:15,marginTop:9},send:{minHeight:48,borderRadius:12,backgroundColor:colors.gold,alignItems:'center',justifyContent:'center',marginTop:17},sendText:{color:colors.midnightNavy,fontSize:13,fontWeight:'900'},disabled:{opacity:0.45},cancel:{alignItems:'center',padding:12},feedback:{fontSize:13,lineHeight:20,marginTop:20},success:{color:'#8DE0A8'},error:{color:'#FFB4A9'}
});
