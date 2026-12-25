package local.song;
import java.util.*;
import java.lang.ref.WeakReference;
import android.app.*;
import android.content.*;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import org.json.*;

public final class Room {
  static WeakReference<Activity> player=new WeakReference<>(null);
  static SharedPreferences prefs;
  static volatile long position;
  static String song="", status="", lead="";
  static volatile NavigableMap<Long,Integer> colors=new TreeMap<>();
  static final Map<String,Deque<String>> waiting=new HashMap<>();
  static final ArrayList<String> codes=new ArrayList<>(), people=new ArrayList<>();
  static final List<JSONObject> videos=new ArrayList<>();
  static boolean asking;
  static Dialog video;
  static final int PINK=0xffff70bd, BLUE=0xff62cdff, BOTH=0xffbe88ff;
  static final Handler ui=new Handler(Looper.getMainLooper());
  public static synchronized void attach(Activity a){
    player=new WeakReference<>(a);
    prefs=a.getSharedPreferences("singer_cues_v1",0);
    load();
  }
  static String name(String x){
    x=x.replaceAll("[\\p{Cntrl}\\p{Cf}]","").trim();
    return x.isEmpty()?"Guest":x.substring(0,Math.min(x.length(),24));
  }
  static void load(){
    TreeMap<Long,Integer> t=new TreeMap<>();
    if(prefs!=null&&!song.isEmpty())try{
      JSONObject j=new JSONObject(prefs.getString(song,"{}"));
      Iterator<String> i=j.keys();
      while(i.hasNext()){String k=i.next();t.put(Long.parseLong(k),j.getInt(k));}
    }catch(Exception ignored){}
    colors=t;
  }
  public static void tick(double ms){position=Math.max(0L,(long)ms);}
  public static int tint(int normal){
    Map.Entry<Long,Integer> e=colors.floorEntry(position);
    return e==null||e.getValue()==0?normal:e.getValue();
  }
  static void mark(String role) throws Exception{
    if(prefs==null||song.isEmpty())return;
    TreeMap<Long,Integer> t=new TreeMap<>(colors);
    if(role.equals("clear"))t.clear();
    else {
      int c=role.equals("her")?PINK:role.equals("his")?BLUE:role.equals("both")?BOTH:0;
      if(t.size()>=1200)return;
      t.put(position,c);
    }
    JSONObject j=new JSONObject();
    for(Map.Entry<Long,Integer> e:t.entrySet())j.put(Long.toString(e.getKey()),e.getValue().intValue());
    prefs.edit().putString(song,j.toString()).apply();colors=t;
  }
  static void extras(JSONObject j)throws Exception{
    j.put("names",new JSONArray(people)).put("lead",lead).put("studioCode",song)
     .put("films",new JSONArray(videos)).put("cueCount",colors.size());
  }
  public static synchronized void state(JSONObject j){
    if(!"state_update".equals(j.optString("type")))return;
    try{
      status=j.optString("status");
      String now=j.optString("current_song_code","");
      if(!now.matches("[0-9]{1,9}"))now="";
      JSONArray queue=j.optJSONArray("queue");
      if(queue==null)return;
      if(!song.equals(now)){
        int found=codes.indexOf(now);
        lead=found<0?"":people.get(found);
        song=now;position=0;load();
      }
      ArrayList<String> next=new ArrayList<>(),tags=new ArrayList<>();
      for(int i=0;i<queue.length();i++){
        String code=queue.optString(i);
        int k=codes.indexOf(code);
        Deque<String> pending=waiting.get(code);
        if(k>=0){codes.remove(k);tags.add(people.remove(k));}
        else if(pending!=null&&!pending.isEmpty())tags.add(pending.removeFirst());
        else tags.add("");
        next.add(code);
      }
      codes.clear();codes.addAll(next);people.clear();people.addAll(tags);
      extras(j);
    }catch(Exception ignored){}
  }
  public static synchronized JSONObject command(String raw){
    try{
      if(raw==null||raw.length()>4096)return null;
      JSONObject j=new JSONObject(raw);
      String op=j.optString("action"),p=j.optString("payload"),who=name(j.optString("singer",""));
      if(op.equals("reserve")||op.equals("priority")){
        if(p.matches("[0-9]{1,9}")&&waiting.size()<1000){
          String k=String.valueOf(Integer.parseInt(p));
          Deque<String> list=waiting.get(k);
          if(list==null){list=new ArrayDeque<>();waiting.put(k,list);}
          if(list.size()<12)list.addLast(who);
        }
        return null;
      }
      if(!op.startsWith("room_"))return null;
      if(op.equals("room_cue")&&p.matches("her|his|both|normal|clear")&&song.equals(j.optString("code")))mark(p);
      if(op.equals("room_add")&&p.matches("[a-zA-Z0-9_-]{11}")&&videos.size()<30){
        String label=j.optString("label","").trim();
        videos.add(new JSONObject().put("id",UUID.randomUUID().toString()).put("key",p)
          .put("who",who).put("label",label.substring(0,Math.min(72,label.length()))));
      }
      if(op.equals("room_open")||op.equals("room_remove")){
        for(int i=0;i<videos.size();i++){
          JSONObject row=videos.get(i);
          if(!p.equals(row.optString("id")))continue;
          if(op.equals("room_remove"))videos.remove(i);
          else if(!asking){asking=true;ui.post(()->ask(row));}
          break;
        }
      }
      JSONObject out=new JSONObject().put("type","room_update");extras(out);return out;
    }catch(Exception ignored){return null;}
  }
  static void ask(JSONObject row){
    Activity a=player.get();
    if(a==null||a.isFinishing()||a.isDestroyed()||!a.hasWindowFocus()||video!=null){asking=false;return;}
    String key=row.optString("key");
    try{
      AlertDialog d=new AlertDialog.Builder(a).setTitle("Play YouTube in SongHub?")
        .setMessage(row.optString("who")+" requested "+row.optString("label")+"\nVideo ID: "+key+"\nPause your song first. The video may contain ads.")
        .setNegativeButton("Cancel",null).setPositiveButton("Open player",(x,y)->open(a,key)).create();
      d.setOnDismissListener(x->asking=false);d.show();
      d.getButton(DialogInterface.BUTTON_NEGATIVE).requestFocus();
      ui.postDelayed(()->{if(d.isShowing())d.dismiss();},15000);
    }catch(RuntimeException ignored){asking=false;}
  }
  static void open(Activity a,String key){
    if(video!=null||!key.matches("[a-zA-Z0-9_-]{11}"))return;
    try{
      WebView w=new WebView(a);
      w.getSettings().setJavaScriptEnabled(true);w.getSettings().setDomStorageEnabled(true);
      w.getSettings().setAllowFileAccess(false);w.getSettings().setAllowContentAccess(false);
      w.setWebViewClient(new WebViewClient(){
        public boolean shouldOverrideUrlLoading(WebView v,String url){return true;}
        public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return r.isForMainFrame();}
      });
      Dialog d=new Dialog(a,android.R.style.Theme_Black_NoTitleBar_Fullscreen);
      d.setContentView(w);d.setOnDismissListener(x->{video=null;w.stopLoading();w.destroy();});
      d.show();video=d;
      String html="<meta name=viewport content='width=device-width,initial-scale=1'><style>body{margin:0;background:#000}iframe{height:100%;width:100%;border:0}</style><iframe src='https://www.youtube.com/embed/"+key+"?playsinline=1' allow='encrypted-media; picture-in-picture' referrerpolicy='strict-origin-when-cross-origin'></iframe>";
      w.loadDataWithBaseURL("https://"+a.getPackageName()+"/",html,"text/html","UTF-8",null);w.requestFocus();
    }catch(Throwable failure){if(video!=null)video.dismiss();Toast.makeText(a,"YouTube player unavailable",Toast.LENGTH_LONG).show();}
  }
}
