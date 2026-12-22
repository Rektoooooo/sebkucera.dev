// Turns a macOS app icon (an 824 tile centred on a 1024 canvas, with its own shadow) into the full-bleed
// square the site's icons are: crops to the tile and fills its transparent corners with the tile's own
// colours (top half from the top edge, bottom half from the bottom edge), so once CSS rounds it at 22.5%
// no pale slivers show. Then: cwebp -q 90 -resize 256 256 <out.png> -o ../public/img/apps/<id>.webp
// usage: swift flatten-icon.swift <icon-1024.png> <out.png>
import AppKit

let a = CommandLine.arguments
let src = NSImage(contentsOfFile: a[1])!.cgImage(forProposedRect: nil, context: nil, hints: nil)!
let rep = NSBitmapImageRep(cgImage: src)
let top = rep.colorAt(x: 512, y: 106)!.usingColorSpace(.sRGB)! // NSBitmapImageRep counts y from the top
let bottom = rep.colorAt(x: 512, y: 918)!.usingColorSpace(.sRGB)!
let n = 824, off = 100
let ctx = CGContext(data: nil, width: n, height: n, bitsPerComponent: 8, bytesPerRow: 0,
                    space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
ctx.setFillColor(bottom.cgColor); ctx.fill(CGRect(x: 0, y: 0, width: n, height: n / 2)) // CG counts y from the bottom
ctx.setFillColor(top.cgColor); ctx.fill(CGRect(x: 0, y: n / 2, width: n, height: n / 2))
ctx.draw(src, in: CGRect(x: -off, y: -off, width: 1024, height: 1024))
try! NSBitmapImageRep(cgImage: ctx.makeImage()!).representation(using: .png, properties: [:])!
  .write(to: URL(fileURLWithPath: a[2]))
