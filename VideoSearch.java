package local.song;
import java.io.*;
import java.util.*;
import java.net.*;
import java.util.concurrent.*;
import org.json.*;
import org.java_websocket.WebSocket;

// Only the requesting phone gets these results. Never download or proxy media.
public final class VideoSearch {
  private static final ThreadPoolExecutor jobs=new ThreadPoolExecutor(1,2,20,TimeUnit.SECONDS,
      new ArrayBlockingQueue<Runnable>(10),r->{Thread t=new Thread(r,"Video titles");t.setDaemon(true);return t;});
  static {jobs.allowCoreThreadTimeOut(true);}
  private static final Map<String,String> recent=new LinkedHashMap<>();
  private static final String SITE="https://www.youtube.com/results?search_query=";
  private static String text(JSONObject o){
    if(o==null)return "";
    JSONArray runs=o.optJSONArray("runs");
    if(runs==null)return o.optString("simpleText","");
    StringBuilder s=new StringBuilder();
    for(int i=0;i<runs.length();i++){JSONObject r=runs.optJSONObject(i);if(r!=null)s.append(r.optString("text",""));}
    return s.toString();
  }
  static JSONArray parse(String html)throws Exception{
    String marker="var ytInitialData = ";
    int i=html.indexOf(marker);
    if(i<0)throw new IOException("Search unavailable");
    JSONObject root=new JSONObject(new JSONTokener(html.substring(i+marker.length())));
    JSONObject contents=root.getJSONObject("contents");
    JSONObject column=contents.optJSONObject("twoColumnSearchResultsRenderer");
    JSONObject section=column==null?contents.getJSONObject("sectionListRenderer"):column.getJSONObject("primaryContents").getJSONObject("sectionListRenderer");
    JSONArray sections=section.getJSONArray("contents"),results=new JSONArray();
    Set<String> seen=new HashSet<>();
    for(int a=0;a<sections.length()&&results.length()<12;a++){
      JSONObject block=sections.getJSONObject(a).optJSONObject("itemSectionRenderer");
      if(block==null)continue;
      JSONArray rows=block.getJSONArray("contents");
      for(int b=0;b<rows.length()&&results.length()<12;b++){
        JSONObject v=rows.getJSONObject(b).optJSONObject("videoRenderer");
        if(v==null||!v.optBoolean("isPlayable",true))continue;
        String id=v.optString("videoId","");
        String title=text(v.optJSONObject("title"));
        if(!id.matches("[A-Za-z0-9_-]{11}")||title.isEmpty()||!seen.add(id))continue;
        results.put(new JSONObject().put("id",id).put("title",title.substring(0,Math.min(160,title.length())))
          .put("channel",text(v.optJSONObject("ownerText"))).put("duration",text(v.optJSONObject("lengthText"))));
      }
    }
    return results;
  }
  static JSONArray lookup(String query)throws Exception{
    synchronized(recent){
      String s=recent.get(query);
      if(s!=null)return new JSONArray(s);
    }
    HttpURLConnection conn=(HttpURLConnection)new URL(SITE+URLEncoder.encode(query,"UTF-8")).openConnection();
    conn.setConnectTimeout(5000);conn.setReadTimeout(6500);conn.setInstanceFollowRedirects(false);
    conn.setRequestProperty("Accept-Language","en");conn.setRequestProperty("Accept-Encoding","identity");
    conn.setRequestProperty("User-Agent","SongHubLocal/1.0");
    try{
      if(conn.getResponseCode()!=200)throw new IOException();
      StringBuilder body=new StringBuilder();
      try(Reader in=new InputStreamReader(conn.getInputStream(),"UTF-8")){
        char[] chunk=new char[8192];int count;
        while((count=in.read(chunk))!=-1){
          if(body.length()+count>4000000)throw new IOException();
          body.append(chunk,0,count);
        }
      }
      JSONArray hits=parse(body.toString());
      synchronized(recent){
        if(recent.size()>=16)recent.remove(recent.keySet().iterator().next());
        recent.put(query,hits.toString());
      }
      return hits;
    }finally{conn.disconnect();}
  }
  private static void reply(WebSocket to,String request,JSONArray hits){
    try{to.send(new JSONObject().put("type","room_results").put("request",request)
      .put("failed",hits==null).put("hits",hits==null?new JSONArray():hits).toString());}catch(Exception ignored){}
  }
  public static boolean handle(String raw,WebSocket to){
    if(raw==null||raw.length()>2048||!raw.contains("room_search"))return false;
    try{
      JSONObject j=new JSONObject(raw);
      if(!"room_search".equals(j.optString("action")))return false;
      String id=j.optString("request",""),q=j.optString("payload","").trim();
      if(id.length()>40||q.length()<2||q.length()>140){reply(to,"",null);return true;}
      try{jobs.execute(()->{try{reply(to,id,lookup(q));}catch(Exception e){reply(to,id,null);}});}
      catch(RejectedExecutionException full){reply(to,id,null);}
      return true;
    }catch(Exception e){return false;}
  }
}

