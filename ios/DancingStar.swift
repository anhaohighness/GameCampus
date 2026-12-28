import UIKit
import WebKit
import AVFoundation

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default)
        return true
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private let game = GameController()
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession,
               options connectionOptions: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let host = UIWindow(windowScene: scene)
        host.rootViewController = game
        window = host
        host.makeKeyAndVisible()
    }

    func sceneWillResignActive(_ scene: UIScene) { game.suspend() }
    func sceneDidBecomeActive(_ scene: UIScene) { game.activate() }
}

// Only a small JSON save file crosses the bridge. No game code or assets are fetched.
private final class SaveStore: NSObject, WKScriptMessageHandler {
    private var file: URL? {
        let folder = try? FileManager.default.url(for: .applicationSupportDirectory,
            in: .userDomainMask, appropriateFor: nil, create: true)
        return folder?.appendingPathComponent("homeward-v2.json")
    }

    var seed: String {
        guard let url = file, let bytes = try? Data(contentsOf: url), bytes.count <= 16384 else { return "" }
        return bytes.base64EncodedString()
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "saveGame", message.frameInfo.isMainFrame,
              message.frameInfo.request.url?.isFileURL == true,
              let text = message.body as? String, let bytes = text.data(using: .utf8),
              bytes.count <= 16384, let url = file,
              let data = try? JSONSerialization.jsonObject(with: bytes) as? [String: Any],
              data["forestVersion"] as? Int == 1 else { return }
        do {
            try bytes.write(to: url, options: .atomic)
        } catch {
            message.webView?.evaluateJavaScript("window.starSaveError?.()", completionHandler: nil)
        }
    }
}

final class GameController: UIViewController, WKNavigationDelegate {
    private var browser: WKWebView?
    private let storage = SaveStore()
    private var attempts = 0
    private var suspended = false
    private let retry = UIButton(type: .system)
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { false }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [] }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.008, green: 0.043, blue: 0.094, alpha: 1)
        retry.setTitle("重新载入舞星  ·  Reload The Dancing Star", for: .normal)
        retry.tintColor = .white
        retry.translatesAutoresizingMaskIntoConstraints = false
        retry.addTarget(self, action: #selector(startOver), for: .touchUpInside)
        view.addSubview(retry)
        NSLayoutConstraint.activate([
            retry.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            retry.centerYAnchor.constraint(equalTo: view.centerYAnchor)
        ])
        loadGame()
    }

    @objc private func startOver() { attempts = 0; loadGame() }

    private func loadGame() {
        browser?.navigationDelegate = nil
        browser?.removeFromSuperview()
        browser = nil
        guard let page = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Game") else {
            retry.isHidden = false
            return
        }
        retry.isHidden = true
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(storage, name: "saveGame")
        let setup = "window.starSaveSeed='\(storage.seed)';window.starNative=true;window.starProfile='campaign';"
        config.userContentController.addUserScript(WKUserScript(source: setup,
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let web = WKWebView(frame: .zero, configuration: config)
        web.translatesAutoresizingMaskIntoConstraints = false
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = .clear
        web.isMultipleTouchEnabled = true
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        view.addSubview(web)
        let area = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            web.leadingAnchor.constraint(equalTo: area.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: area.trailingAnchor),
            web.topAnchor.constraint(equalTo: area.topAnchor),
            web.bottomAnchor.constraint(equalTo: area.bottomAnchor)
        ])
        browser = web
        web.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
    }

    func suspend() {
        suspended = true
        browser?.evaluateJavaScript("window.starSuspend?.()", completionHandler: nil)
    }

    func activate() {
        suspended = false
        browser?.evaluateJavaScript("window.starActivate?.()", completionHandler: nil)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if suspended { suspend() }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let page = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Game")
        let allowed = action.targetFrame?.isMainFrame == true && page != nil &&
            action.request.url?.standardizedFileURL == page?.standardizedFileURL
        decisionHandler(allowed ? .allow : .cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        attempts += 1
        if attempts < 3 { loadGame() } else { showRetry() }
    }

    private func showRetry() {
        browser?.isHidden = true
        retry.isHidden = false
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                 withError error: Error) { showRetry() }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!,
                 withError error: Error) { showRetry() }
}
