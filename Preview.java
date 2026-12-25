package local.song;
import com.sun.net.httpserver.*;
import java.net.*;
import java.nio.file.*;
import java.util.concurrent.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.*;
public class Preview {
 static Path src=Path.of("../outputs/SongHub-edit");
 static void send(HttpExchange e,String mime,byte[] b)throws Exception{
  e.getResponseHeaders().set("Content-Type",mime);e.sendResponseHeaders(200,b.length);e.getResponseBody().write(b);
 }
 static void serve(HttpExchange e){
  try{
   if(!"127.0.0.1:8796".equals(e.getRequestHeaders().getFirst("Host"))||!"GET".equals(e.getRequestMethod())){e.sendResponseHeaders(403,-1);return;}
   String p=e.getRequestURI().getPath();
   e.getResponseHeaders().set("Cache-Control","no-store");
   e.getResponseHeaders().set("X-Content-Type-Options","nosniff");
   e.getResponseHeaders().set("Content-Security-Policy","default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src 'self' https://www.youtube.com; frame-ancestors 'self'");
   if(p.equals("/search")){
    if(!"yes".equals(e.getRequestHeaders().getFirst("X-Preview"))){e.sendResponseHeaders(403,-1);return;}
    String q=URLDecoder.decode(e.getRequestURI().getRawQuery(),"UTF-8");
    if(q.length()<2||q.length()>140){e.sendResponseHeaders(400,-1);return;}
    send(e,"application/json",VideoSearch.lookup(q).toString().getBytes(StandardCharsets.UTF_8));
   }else if(p.equals("/catalog"))send(e,"application/json",Files.readAllBytes(Path.of("catalog.json")));
   else if(p.equals("/remote")){
    String html=Files.readString(Path.of("editable/assets/webremote/remote.html"));
    html=html.replace("ws = new WebSocket(wsUrl);","ws = new PracticeSocket();").replace("<head>","<head><script src='/practice.js'></script>").replace("innerText = \"Connected\"","innerText = \"Practice\"").replace("Ask TV to open","Preview here");
    if(html.contains("new WebSocket(")||!html.contains("new PracticeSocket()"))throw new IOException();
    send(e,"text/html;charset=utf-8",html.getBytes(StandardCharsets.UTF_8));
   }else if(p.equals("/practice.js"))send(e,"text/javascript;charset=utf-8",Files.readAllBytes(src.resolve("practice.js")));
   else if(p.equals("/"))send(e,"text/html;charset=utf-8",Files.readAllBytes(src.resolve("preview.html")));
   else if(p.equals("/canals.jpg"))send(e,"image/jpeg",Files.readAllBytes(Path.of("canals-preview.jpg")));
   else e.sendResponseHeaders(404,-1);
  }catch(Exception err){try{e.sendResponseHeaders(502,-1);}catch(Exception ignored){}}finally{e.close();}
 }
 public static void main(String[] args)throws Exception{
  HttpServer s=HttpServer.create(new InetSocketAddress("127.0.0.1",8796),10);
  s.createContext("/",Preview::serve);s.setExecutor(Executors.newFixedThreadPool(5));s.start();
 }
}
