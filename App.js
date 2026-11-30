import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, ImageBackground, SafeAreaView, ScrollView, StatusBar, Text, TextInput, TouchableOpacity, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as AuthSession from "expo-auth-session";
import { supabase } from "./src/supabase";
import useUpdateCheck from "./useUpdateCheck";

WebBrowser.maybeCompleteAuthSession();

const CATEGORIES = ["Barchasi","Jangari","Sarguzasht","Komediya","Qo'rqinchli","Romantika","Drama","Fantastika","Anime","Kriminal","Triller"];
const RED = "#ff3048";

function GlassButton({ title, onPress, secondary=false }) {
  return <TouchableOpacity onPress={onPress} style={{borderWidth:1,borderColor:secondary?"#ffffff30":RED+"99",backgroundColor:secondary?"#ffffff12":"#ff304825",paddingVertical:13,paddingHorizontal:16,borderRadius:16,marginVertical:5}}>
    <Text style={{color:"#fff",fontWeight:"700",textAlign:"center"}}>{title}</Text>
  </TouchableOpacity>;
}

export default function App() {
  useUpdateCheck();
  const [session,setSession] = useState(null);
  const [profile,setProfile] = useState(null);
  const [movies,setMovies] = useState([]);
  const [category,setCategory] = useState("Barchasi");
  const [query,setQuery] = useState("");
  const [tab,setTab] = useState("home");
  const [busy,setBusy] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({data}) => { setSession(data.session); setBusy(false); });
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadProfileAndMovies();
    else { setProfile(null); setMovies([]); }
  }, [session]);

  async function loadProfileAndMovies() {
    const user = session.user;
    const {data:p} = await supabase.from("profiles").select("*").eq("id",user.id).maybeSingle();
    setProfile(p);
    const {data,error} = await supabase.from("movies").select("*").eq("published",true).order("created_at",{ascending:false});
    if (error) console.log(error.message);
    setMovies(data || []);
  }

async function signIn() {
  try {
    const redirectTo = AuthSession.makeRedirectUri();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo, skipBrowserRedirect: true },
    });
    if (error) throw error;
    const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (res.type !== "success") {
      Alert.alert("Qaytmadi", res.type + "\n" + redirectTo);
      return;
    }
    const p = {};
    res.url.split(/[?#&]/).slice(1).forEach((x) => {
      const [k, v] = x.split("=");
      p[k] = decodeURIComponent(v || "");
    });
    const r = p.code
      ? await supabase.auth.exchangeCodeForSession(p.code)
      : await supabase.auth.setSession({
          access_token: p.access_token,
          refresh_token: p.refresh_token,
        });
    if (r.error) throw r.error;
  } catch (e) {
    Alert.alert("Xato", e.message);
  }
}

  async function signOut() { await supabase.auth.signOut(); }

  const filtered = movies.filter(m =>
    (category==="Barchasi" || (m.genres||[]).includes(category)) &&
    (m.title||"").toLowerCase().includes(query.toLowerCase())
  );

  if (busy) return <SafeAreaView style={styles.center}><ActivityIndicator color={RED}/></SafeAreaView>;

  if (!session) return <SafeAreaView style={styles.container}>
    <StatusBar barStyle="light-content"/>
    <View style={styles.hero}>
      <Text style={styles.logo}>SERI <Text style={{color:RED}}>FILM</Text></Text>
      <Text style={styles.tag}>YOUR CINEMA. YOUR WORLD.</Text>
      <Text style={styles.headline}>Kino olami{'\n'}kaftingda.</Text>
      <Text style={styles.muted}>Sevimli filmlaringiz va seriallaringizni bir joyda kashf eting.</Text>
      <GlassButton title="Google orqali kirish" onPress={signIn}/>
      <Text style={styles.small}>Davom etish orqali xizmat shartlariga rozilik bildirasiz.</Text>
    </View>
  </SafeAreaView>;

  return <SafeAreaView style={styles.container}>
    <StatusBar barStyle="light-content"/>
    <View style={[styles.top, {marginTop: 40}]}>
      <Text style={styles.logoSmall}>SERI <Text style={{color:RED}}>FILM</Text></Text>
      <Text style={styles.muted}>{profile?.display_name || session.user.email}</Text>
    </View>
    {tab==="admin" && profile?.role==="admin" ? <AdminScreen onRefresh={loadProfileAndMovies}/> :
    tab==="profile" ? <View style={{padding:20}}>
      <Text style={styles.heading}>Profil</Text><Text style={styles.muted}>{session.user.email}</Text>
      {profile?.role==="admin" && <GlassButton title="Admin panel" onPress={()=>setTab("admin")}/>}
      <GlassButton title="Chiqish" onPress={signOut} secondary/>
    </View> :
    <ScrollView contentContainerStyle={{paddingBottom:30}}>
      <View style={styles.banner}>
        <Text style={styles.tag}>SERI FILM ORIGINAL</Text>
        <Text style={styles.headline}>Yangi olamni{'\n'}kashf et.</Text>
        <Text style={styles.muted}>Eng sara filmlar bir joyda</Text>
      </View>
      <TextInput value={query} onChangeText={setQuery} placeholder="Kino yoki serial qidirish..." placeholderTextColor="#8f94a3" style={styles.search}/>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{paddingHorizontal:14,marginVertical:10}}>
        {CATEGORIES.map(c=><TouchableOpacity key={c} onPress={()=>setCategory(c)} style={[styles.chip,category===c&&styles.chipActive]}><Text style={{color:"#fff"}}>{c}</Text></TouchableOpacity>)}
      </ScrollView>
      <Text style={styles.heading}>Tavsiya etilgan</Text>
      {filtered.length===0 ? <Text style={styles.mutedPad}>Hozircha kino yo‘q. Admin paneldan kontent qo‘shing.</Text> :
      <FlatList data={filtered} numColumns={2} scrollEnabled={false} keyExtractor={item=>String(item.id)} contentContainerStyle={{paddingHorizontal:12}} renderItem={({item})=><MovieCard movie={item}/>}/>}
    </ScrollView>}
    <View style={styles.nav}>
      <Nav label="Bosh sahifa" active={tab==="home"} onPress={()=>setTab("home")}/>
      <Nav label="Qidiruv" active={tab==="search"} onPress={()=>setTab("home")}/>
      <Nav label="Profil" active={tab==="profile"} onPress={()=>setTab("profile")}/>
    </View>
  </SafeAreaView>;
}

function MovieCard({movie}) {
  return <TouchableOpacity style={styles.card} onPress={()=>Alert.alert(movie.title,movie.description||"Tavsif mavjud emas.")}>
    {movie.poster_url ? <ImageBackground source={{uri:movie.poster_url}} style={styles.poster} imageStyle={{borderRadius:15}}/> : <View style={[styles.poster,{alignItems:"center",justifyContent:"center"}]}><Text style={styles.muted}>POSTER</Text></View>}
    <Text style={styles.movieTitle} numberOfLines={1}>{movie.title}</Text>
    <Text style={styles.small}>{movie.release_year||"—"}  •  {(movie.genres||[]).join(", ")}</Text>
  </TouchableOpacity>;
}

function Nav({label,active,onPress}) {
  return <TouchableOpacity onPress={onPress} style={{flex:1,padding:12}}><Text style={{color:active?RED:"#a8adba",textAlign:"center",fontSize:12,fontWeight:"700"}}>{label}</Text></TouchableOpacity>;
}

function AdminScreen({onRefresh}) {
  const [title,setTitle]=useState(""); const [description,setDescription]=useState("");
  const [poster,setPoster]=useState(""); const [video,setVideo]=useState(""); const [year,setYear]=useState("");
  const [genre,setGenre]=useState("Drama");
  async function addMovie() {
    if(!title.trim()) return Alert.alert("Xatolik","Kino nomini kiriting.");
    const {error}=await supabase.from("movies").insert({title,description,poster_url:poster||null,video_url:video||null,release_year:year?Number(year):null,genres:[genre],published:true});
    if(error) Alert.alert("Saqlanmadi",error.message);
    else { Alert.alert("Tayyor","Kino katalogga qo‘shildi."); setTitle("");setDescription("");setPoster("");setVideo("");setYear("");onRefresh(); }
  }
  return <ScrollView style={{padding:18}}>
    <Text style={styles.heading}>Admin panel</Text>
    <Text style={styles.muted}>Yangi kino qo‘shish</Text>
    {[["Kino nomi",title,setTitle],["Tavsif",description,setDescription],["Poster URL",poster,setPoster],["Video URL (ruxsatli manba)",video,setVideo],["Yili",year,setYear],["Janr",genre,setGenre]].map(([p,v,f])=><TextInput key={p} placeholder={p} placeholderTextColor="#888" value={v} onChangeText={f} style={styles.search}/>)}
    <GlassButton title="Kinoni joylash" onPress={addMovie}/>
  </ScrollView>;
}

const styles={
  container:{flex:1,backgroundColor:"#080a12"},
  center:{flex:1,backgroundColor:"#080a12",alignItems:"center",justifyContent:"center"},
  hero:{flex:1,justifyContent:"center",padding:28,backgroundColor:"#0b0d18"},
  logo:{fontSize:34,fontWeight:"900",letterSpacing:2,color:"#fff"},
  logoSmall:{fontSize:22,fontWeight:"900",letterSpacing:1,color:"#fff"},
  tag:{color:RED,fontSize:10,fontWeight:"800",letterSpacing:3,marginTop:8},
  headline:{fontSize:38,fontWeight:"900",color:"#fff",marginTop:24,lineHeight:44},
  muted:{color:"#a4a8b6",fontSize:13,marginTop:8},
  small:{color:"#818696",fontSize:10,marginTop:6},
  top:{paddingHorizontal:18,paddingVertical:12,flexDirection:"row",justifyContent:"space-between",alignItems:"center",borderBottomWidth:1,borderBottomColor:"#ffffff18"},
  banner:{margin:14,padding:22,minHeight:190,justifyContent:"center",borderRadius:22,borderWidth:1,borderColor:"#ffffff22",backgroundColor:"#24121c"},
  search:{marginHorizontal:14,marginVertical:7,padding:14,borderRadius:15,color:"#fff",backgroundColor:"#ffffff12",borderWidth:1,borderColor:"#ffffff22"},
  chip:{paddingHorizontal:15,paddingVertical:9,marginRight:8,borderRadius:20,backgroundColor:"#ffffff12",borderWidth:1,borderColor:"#ffffff20"},
  chipActive:{backgroundColor:"#ff304833",borderColor:RED},
  heading:{color:"#fff",fontSize:21,fontWeight:"800",marginHorizontal:16,marginVertical:12},
  mutedPad:{color:"#a4a8b6",padding:20},
  card:{flex:1,margin:6,marginBottom:16},
  poster:{height:210,backgroundColor:"#202433",borderRadius:15,borderWidth:1,borderColor:"#ffffff20",overflow:"hidden"},
  movieTitle:{color:"#fff",fontWeight:"800",marginTop:8},
  nav:{flexDirection:"row",backgroundColor:"#10121dcc",borderTopWidth:1,borderColor:"#ffffff20"}
};
