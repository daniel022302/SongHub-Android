import java.util.zip.*;
import java.util.*;
import java.nio.file.*;
import java.io.*;
public class Preserve {
 static void add(ZipOutputStream o,String name,InputStream in,boolean stored)throws Exception{
  try(in){
   byte[] b=in.readAllBytes();
   ZipEntry z=new ZipEntry(name);
   if(stored){CRC32 c=new CRC32();c.update(b);z.setMethod(ZipEntry.STORED);z.setSize(b.length);z.setCompressedSize(b.length);z.setCrc(c.getValue());}
   o.putNextEntry(z);o.write(b);o.closeEntry();
  }
 }
 static boolean signature(String name){return name.matches("(?i)META-INF/[^/]+[.](MF|SF|RSA|DSA|EC)");}
 public static void main(String[] args)throws Exception{
  try(ZipFile base=new ZipFile("songhub.apk");ZipFile patch=new ZipFile("unsigned.apk")){
   if(args.length>0){
    try(ZipFile out=new ZipFile(args[0])){
     int n=0;
     for(ZipEntry e:Collections.list(base.entries())){
      String name=e.getName();if(signature(name))continue;
      ZipFile src=name.equals("classes.dex")||name.equals("assets/webremote/remote.html")?patch:base;
      if(out.getEntry(name)==null||!Arrays.equals(src.getInputStream(src.getEntry(name)).readAllBytes(),out.getInputStream(out.getEntry(name)).readAllBytes()))throw new IOException(name);
      n++;
     }
     if(!Arrays.equals(out.getInputStream(out.getEntry("classes2.dex")).readAllBytes(),Files.readAllBytes(Path.of("roomdex/classes.dex"))))throw new IOException("classes2");
     System.out.println("PASS "+n+" expected entries plus new classes2.dex");
    }return;
   }
   try(ZipOutputStream o=new ZipOutputStream(new FileOutputStream("preserved.apk"))){
    for(ZipEntry e:Collections.list(base.entries())){
     String name=e.getName();if(signature(name))continue;
     ZipFile src=name.equals("classes.dex")||name.equals("assets/webremote/remote.html")?patch:base;
     add(o,name,src.getInputStream(src.getEntry(name)),e.getMethod()==0);
    }
    add(o,"classes2.dex",Files.newInputStream(Path.of("roomdex/classes.dex")),false);
   }
  }
 }
}
