// Prints the bounding box (x y w h, in image pixels) of an image's content: pixels that are opaque and
// darker than `dark` (a black panel on white), or lighter than `light` (a window on black).
// usage: swift bbox.swift <image> dark|light <threshold 0-255>
import AppKit
let a = CommandLine.arguments
let rep = NSBitmapImageRep(data: try! Data(contentsOf: URL(fileURLWithPath: a[1])))!
let mode = a[2], t = Double(a[3])! / 255
var minX = Int.max, minY = Int.max, maxX = -1, maxY = -1
for y in stride(from: 0, to: rep.pixelsHigh, by: 2) {
  for x in stride(from: 0, to: rep.pixelsWide, by: 2) {
    guard let c = rep.colorAt(x: x, y: y)?.usingColorSpace(.sRGB), c.alphaComponent > 0.9 else { continue }
    let l = 0.2126 * c.redComponent + 0.7152 * c.greenComponent + 0.0722 * c.blueComponent
    if mode == "dark" ? l < t : l > t { minX = min(minX, x); maxX = max(maxX, x); minY = min(minY, y); maxY = max(maxY, y) }
  }
}
print(minX, minY, maxX - minX + 2, maxY - minY + 2, "of", rep.pixelsWide, rep.pixelsHigh, rep.hasAlpha ? "alpha" : "opaque")
