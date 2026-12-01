import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase, isConfigured } from './src/lib/supabase';

type Vendor = { id: string; business_name: string; slug: string; description: string; city: string; neighborhood: string; vendor_services: { category: string; title: string; starting_price: number | null; price_unit: string }[] };

export default function App() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [email, setEmail] = useState(''); const [code, setCode] = useState('');
  const [authenticated, setAuthenticated] = useState(false); const [codeSent, setCodeSent] = useState(false);
  const [loading, setLoading] = useState(true); const [message, setMessage] = useState('');
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [eventType, setEventType] = useState('Wedding'); const [eventDate, setEventDate] = useState(''); const [guestCount, setGuestCount] = useState(''); const [phone, setPhone] = useState(''); const [details, setDetails] = useState('');

  const loadVendors = useCallback(async () => {
    if (!isConfigured) { setLoading(false); return; }
    const { data, error } = await supabase.from('vendor_profiles').select('id,business_name,slug,description,city,neighborhood,vendor_services(category,title,starting_price,price_unit)').eq('listing_status', 'published').order('business_name');
    if (error) setMessage(error.message); else setVendors((data ?? []) as Vendor[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    // Load marketplace data and subscribe to the native auth session.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadVendors();
    void supabase.auth.getSession().then(({ data }) => setAuthenticated(Boolean(data.session)));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setAuthenticated(Boolean(session)));
    return () => listener.subscription.unsubscribe();
  }, [loadVendors]);

  async function sendCode() {
    setMessage('');
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
    if (error) setMessage(error.message); else { setCodeSent(true); setMessage(`Enter the one-time code sent to ${email.trim()}.`); }
  }

  async function verifyCode() {
    setMessage('');
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
    if (error) setMessage(error.message); else setMessage('Signed in. You can now contact vendors.');
  }

  async function signOut() { await supabase.auth.signOut(); setMessage('You have signed out.'); }
  async function sendInquiry() {
    if (!selectedVendor) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setMessage('Sign in with an email code to contact this vendor.'); return; }
    if (!phone.trim()) { setMessage('Add a phone number so the vendor can reach you.'); return; }
    const { error } = await supabase.from('inquiries').insert({ customer_id: user.id, vendor_id: selectedVendor.id, event_type: eventType, event_date: eventDate || null, guest_count: guestCount ? Number(guestCount) : null, phone: phone.trim(), message: details.trim() });
    if (error) setMessage(error.message); else { setMessage(`Your inquiry was sent to ${selectedVendor.business_name}.`); setSelectedVendor(null); }
  }

  return <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
    <View style={styles.header}><Text style={styles.brand}>Shaadi<Text style={styles.gold}>Hub</Text></Text>{authenticated ? <Pressable onPress={signOut}><Text style={styles.link}>Sign out</Text></Pressable> : <Text style={styles.badge}>ANDROID PREVIEW</Text>}</View>
    <Text style={styles.eyebrow}>CELEBRATIONS, THOUGHTFULLY PLANNED</Text><Text style={styles.title}>Find the people who make it special.</Text><Text style={styles.intro}>Explore wedding vendors in Hyderabad. Sign in when you’re ready to send an inquiry.</Text>
    {!isConfigured && <View style={styles.notice}><Text style={styles.noticeTitle}>Connect the marketplace</Text><Text style={styles.body}>Copy apps/android/.env.example to .env.local and add the same Supabase URL and publishable key used by the website.</Text></View>}
    {!authenticated && isConfigured && <View style={styles.authCard}><Text style={styles.cardTitle}>Sign in with an email code</Text><TextInput style={styles.input} placeholder="Email address" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />{codeSent && <TextInput style={styles.input} placeholder="One-time code" keyboardType="number-pad" value={code} onChangeText={setCode} />}<Pressable style={styles.button} onPress={codeSent ? verifyCode : sendCode}><Text style={styles.buttonText}>{codeSent ? 'Verify and sign in' : 'Send email code'}</Text></Pressable></View>}
    {message ? <Text style={styles.message}>{message}</Text> : null}
    {selectedVendor && <View style={styles.authCard}><Text style={styles.cardTitle}>Ask {selectedVendor.business_name}</Text><TextInput style={styles.input} placeholder="Event type (Nikah, Reception…)" value={eventType} onChangeText={setEventType} /><TextInput style={styles.input} placeholder="Event date (YYYY-MM-DD)" value={eventDate} onChangeText={setEventDate} /><TextInput style={styles.input} placeholder="Guest count" keyboardType="number-pad" value={guestCount} onChangeText={setGuestCount} /><TextInput style={styles.input} placeholder="Phone number" keyboardType="phone-pad" value={phone} onChangeText={setPhone} /><TextInput style={styles.input} placeholder="Tell the vendor what you need" multiline value={details} onChangeText={setDetails} /><Pressable style={styles.button} onPress={sendInquiry}><Text style={styles.buttonText}>{authenticated ? 'Send inquiry' : 'Sign in to send inquiry'}</Text></Pressable><Pressable onPress={() => setSelectedVendor(null)}><Text style={styles.link}>Cancel</Text></Pressable></View>}
    <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Explore vendors</Text><Text style={styles.body}>Hyderabad</Text></View>
    {loading ? <ActivityIndicator color="#174b3b" /> : vendors.length ? <FlatList scrollEnabled={false} data={vendors} keyExtractor={(item) => item.id} renderItem={({ item }) => <VendorCard vendor={item} onInquire={() => { setMessage(authenticated ? '' : 'Sign in with an email code to send an inquiry.'); setSelectedVendor(item); }} />} /> : <View style={styles.empty}><Text style={styles.cardTitle}>No live listings yet</Text><Text style={styles.body}>Approved vendor profiles will appear here. Apply the Supabase migrations and publish a listing from the admin console.</Text></View>}
    <Text style={styles.footer}>ShaadiHub · Helping every celebration find its people</Text>
  </ScrollView></SafeAreaView>;
}

function VendorCard({ vendor, onInquire }: { vendor: Vendor; onInquire: () => void }) {
  const service = vendor.vendor_services?.[0];
  return <View style={styles.vendorCard}><Text style={styles.category}>{service?.category ?? 'Wedding vendor'}</Text><Text style={styles.vendorName}>{vendor.business_name}</Text><Text style={styles.location}>{vendor.neighborhood ? `${vendor.neighborhood}, ` : ''}{vendor.city}</Text><Text style={styles.body} numberOfLines={3}>{vendor.description}</Text><View style={styles.cardFooter}><Text style={styles.price}>{service?.starting_price == null ? 'Ask for a quote' : `₹${service.starting_price.toLocaleString('en-IN')} ${service.price_unit}`}</Text><Pressable style={styles.smallButton} onPress={onInquire}><Text style={styles.smallButtonText}>Contact vendor</Text></Pressable></View></View>;
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#faf8f2' }, content: { paddingHorizontal: 22, paddingBottom: 36 }, header: { height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, brand: { fontFamily: 'Georgia', fontSize: 22, fontWeight: '700', color: '#174b3b' }, gold: { color: '#aa7929' }, badge: { color: '#777d76', fontSize: 10, letterSpacing: 1.1 }, link: { color: '#174b3b', fontWeight: '700' }, eyebrow: { marginTop: 28, color: '#aa7929', fontSize: 10, letterSpacing: 1.6, fontWeight: '700' }, title: { marginTop: 14, color: '#173b30', fontFamily: 'Georgia', fontSize: 36, lineHeight: 42, fontWeight: '700' }, intro: { marginTop: 12, color: '#626b64', fontSize: 15, lineHeight: 23 }, notice: { marginTop: 20, padding: 16, backgroundColor: '#f4ead2', borderRadius: 14 }, noticeTitle: { fontSize: 14, fontWeight: '700', color: '#173b30', marginBottom: 6 }, body: { color: '#707872', lineHeight: 21 }, authCard: { marginTop: 20, backgroundColor: '#fffefa', borderRadius: 14, padding: 18, borderWidth: 1, borderColor: '#e9e4d9' }, cardTitle: { fontSize: 17, fontWeight: '700', color: '#173b30', marginBottom: 10 }, input: { borderWidth: 1, borderColor: '#e9e4d9', borderRadius: 9, backgroundColor: 'white', padding: 12, marginTop: 9 }, button: { marginTop: 12, padding: 13, alignItems: 'center', backgroundColor: '#174b3b', borderRadius: 9 }, buttonText: { color: 'white', fontWeight: '700' }, message: { color: '#174b3b', marginTop: 12, lineHeight: 20 }, sectionHeading: { marginTop: 34, marginBottom: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }, sectionTitle: { fontFamily: 'Georgia', fontSize: 24, fontWeight: '700', color: '#173b30' }, vendorCard: { backgroundColor: '#fffefa', borderWidth: 1, borderColor: '#e9e4d9', borderRadius: 14, padding: 17, marginBottom: 13 }, category: { fontSize: 10, letterSpacing: 1, textTransform: 'uppercase', color: '#aa7929', fontWeight: '700' }, vendorName: { marginTop: 7, fontSize: 20, fontWeight: '700', color: '#173b30' }, location: { marginTop: 4, color: '#777d76', fontSize: 12 }, cardFooter: { marginTop: 15, paddingTop: 13, borderTopWidth: 1, borderTopColor: '#eee9df', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }, price: { color: '#173b30', fontWeight: '700', flexShrink: 1 }, smallButton: { backgroundColor: '#eaf0eb', borderRadius: 8, paddingVertical: 9, paddingHorizontal: 11 }, smallButtonText: { color: '#174b3b', fontWeight: '700', fontSize: 11 }, empty: { padding: 20, backgroundColor: '#fffefa', borderRadius: 14 }, footer: { textAlign: 'center', marginTop: 28, color: '#92968f', fontSize: 11 } });
