// usage: swift render.swift in.svg out.png size
import AppKit
import WebKit

let args = CommandLine.arguments
let input = URL(fileURLWithPath: args[1])
let output = URL(fileURLWithPath: args[2])
let size = CGFloat(Double(args[3])!)

class Delegate: NSObject, WKNavigationDelegate {
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) {
            let cfg = WKSnapshotConfiguration()
            cfg.rect = CGRect(x: 0, y: 0, width: size, height: size)
            cfg.snapshotWidth = NSNumber(value: Double(size))
            cfg.afterScreenUpdates = true
            webView.takeSnapshot(with: cfg) { image, error in
                guard let image = image, let tiff = image.tiffRepresentation,
                      let rep = NSBitmapImageRep(data: tiff) else {
                    print("snapshot failed: \(String(describing: error))"); exit(1)
                }
                // resample to exact pixel size
                let out = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size), pixelsHigh: Int(size),
                                           bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                                           colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
                NSGraphicsContext.saveGraphicsState()
                NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: out)
                NSGraphicsContext.current?.imageInterpolation = .high
                rep.draw(in: NSRect(x: 0, y: 0, width: size, height: size))
                NSGraphicsContext.restoreGraphicsState()
                try! out.representation(using: .png, properties: [:])!.write(to: output)
                exit(0)
            }
        }
    }
}

let app = NSApplication.shared
let svg = try! String(contentsOf: input, encoding: .utf8)
let html = """
<html><head><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}
svg{display:block;width:\(Int(size))px;height:\(Int(size))px}</style></head><body>\(svg)</body></html>
"""
let web = WKWebView(frame: NSRect(x: 0, y: 0, width: size, height: size))
web.setValue(false, forKey: "drawsBackground")
let delegate = Delegate()
web.navigationDelegate = delegate
web.loadHTMLString(html, baseURL: nil)
app.run()
