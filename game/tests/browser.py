"""Run against Vite with python tests/browser.py. Requires Playwright and Chromium."""
import json, os, shutil
from playwright.sync_api import sync_playwright

url=os.environ.get("SUNHOLD_URL","http://127.0.0.1:5173/")+"?dev&webgl"
errors=[]
desktop = os.environ.get("SUNHOLD_DESKTOP") == "1"
frames = 600 if desktop else 32
with sync_playwright() as pw:
    if desktop:
        browser=pw.chromium.launch(channel="chrome",headless=False)
    else:
        browser=pw.chromium.launch(executable_path=shutil.which("chromium"),
            args=["--ignore-gpu-blocklist","--use-gl=angle","--use-angle=gl-egl"])
    page=browser.new_page(viewport={"width":1920,"height":1080} if desktop else {"width":960,"height":540})
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text[:200]) if m.type=="error" else None)
    js=page.evaluate
    def ready():
        page.wait_for_function("window.land && !document.querySelector('#loading') && !land.stream.busy",timeout=120000)
    page.goto(url,timeout=90000)
    ready()
    print("renderer",js("[land.engine.getGlInfo().renderer,land.engine.getRenderWidth(),land.engine.getRenderHeight()]"),flush=True)
    # Stop drawing for accelerated fixed-step checks. The same worker stays active.
    js("""()=>{land.engine.stopRenderLoop();window.locate=(x,z)=>{
      const {stream:s,player:p}=land;s.update(x,z);p.pos.set(x,s.region.ground(x,z),z);
      p.contacts(true);p.vy=0;p.grounded=true
    }}""")
    page.keyboard.press("m")
    page.mouse.click(500,240)
    assert js("land.save.mark.length") == 2
    page.locator("#atlas section button").first.click()
    for count in (4,5,6):
        page.locator("#season select").select_option(str(count))
        assert page.locator("article span").count()==3*count
    page.keyboard.press("Escape")
    assert js("""()=>{let {player:p}=land;let top=0;
      for(let i=0;i<120;i++){p.step(1/90,0,0,i===0,0);top=Math.max(top,p.pos.y)}
      return top>2.4&&p.grounded&&Math.abs(p.pos.y-p.floor(0,0))<.001}""")
    travel=js("""async()=>{
      const {player:p,stream:s,cam}=land;
      const log=[];
      let maxStep=0,total=0;
      for(let leg=0;leg<8;leg++){
        const sign=leg%2?-1:1;
        for(let j=0;j<790;j++){
          s.update(p.pos.x,p.pos.z,0,sign);
          if(j%60===0)while(s.busy)await new Promise(resolve=>setTimeout(resolve,10));
          const y=p.pos.y;
          p.step(1/90,0,sign*7.4,false,0);
          if(j%9===0){p.camera(cam);if(!Number.isFinite(cam.position.y))throw Error("camera")}
          maxStep=Math.max(maxStep,Math.abs(p.pos.y-y));total++;
        }
        log.push([+p.pos.z.toFixed(1),s.active.size,s.cache.size,s.evicted,s.scene.meshes.length]);
      }
      return {total,maxStep,log}
    }""")
    print("traversal",travel,flush=True)
    assert all((row[0]>63 if i%2==0 else row[0]<1) and row[2]<=18 for i,row in enumerate(travel["log"]))
    assert travel["maxStep"]<.3
    js("locate(-7,5)")
    assert js("""()=>{let p=land.player;for(let i=0;i<109;i++)p.step(1/90,0,4.6,false,0);return p.pos.z>10}""")
    js("land.interact(true)")
    assert page.locator("#bench").is_visible()
    page.keyboard.press("Escape")
    js("locate(-3,2);land.interact(true);land.interact(true)")
    assert js("land.save.wood")==18
    js("locate(3.5,4);land.interact(true)")
    assert js("land.save.stone")==14
    page.reload(timeout=90000);ready()
    assert js("land.save.wood===18&&land.save.stone===14&&land.save.mark.length===2&&!land.stream.nearby(-3,3,1).length")
    print("save and reload passed",flush=True)
    for name,x,z in [("meadow",0,0),("forest",-72,46),("bridge",0,41),("alpine",16,490),("crossing",0,30),("return",0,0)]:
        js("""([x,z])=>{let {player:p,stream:s}=land;s.update(x,z);p.pos.set(x,s.region.ground(x,z),z);p.contacts(true);p.vy=0;p.grounded=true}""",[x,z])
        ready()
        page.wait_for_timeout(800)
        if name=="crossing":page.keyboard.down("w")
        js("land.samples.length=0")
        page.wait_for_function(f"land.samples.length>={frames}",timeout=240000)
        page.keyboard.up("w")
        print(name,json.dumps(js("""()=>{
          const {samples,stats,stream:s,scene,player:p}=land;
          const a=[...samples].sort((x,y)=>x-y);
          const pct=n=>Math.round(a[Math.ceil(a.length*n)-1]);
          return {frames:a.length,fps:+(1000*a.length/a.reduce((v,b)=>v+b)).toFixed(2),
            p50:pct(.5),p95:pct(.95),p99:pct(.99),over250:a.filter(v=>v>250).length,
            draws:stats.drawCallsCounter.current,indices:scene.getActiveIndices(),tiles:s.active.size,
            cache:s.cache.size,meshes:scene.meshes.length,z:p.pos.z}
        }""")),flush=True)
    browser.close()
    assert not errors,errors
