import com.google.zxing.*;
import com.google.zxing.common.BitMatrix;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
public class QR{
 public static void main(String[] args)throws Exception{
  BitMatrix m=new MultiFormatWriter().encode(args[0],BarcodeFormat.QR_CODE,410,410);
  BufferedImage b=new BufferedImage(410,410,BufferedImage.TYPE_BYTE_BINARY);
  for(int x=0;x<410;x++)for(int y=0;y<410;y++)b.setRGB(x,y,m.get(x,y)?0xff000000:0xffffffff);
  ImageIO.write(b,"png",System.out);
 }
}
