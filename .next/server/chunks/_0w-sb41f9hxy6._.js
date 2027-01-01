module.exports=[64558,e=>{"use strict";var t=e.i(47909),a=e.i(74017),o=e.i(96250),r=e.i(59756),n=e.i(61916),s=e.i(74677),i=e.i(69741),h=e.i(16795),d=e.i(87718),l=e.i(95169),u=e.i(47587),c=e.i(66012),w=e.i(70101),f=e.i(26937),p=e.i(10372),g=e.i(93695),m=e.i(9580);e.i(52474);var b=e.i(220);let y=new t.AppRouteRouteModule({definition:{kind:a.f.APP_ROUTE,page:"/api/books/offline/route",pathname:"/api/books/offline",filename:"route",bundlePath:""},distDir:".next",relativeProjectDir:"",resolvedPagePath:"[project]/src/app/api/books/offline/route.ts",nextConfigOutput:"standalone",userland:()=>e.r(95998),...{}}),{workAsyncStorage:v,workUnitAsyncStorage:k,serverHooks:R}=y;async function P(e,t,a){a.requestMeta&&(0,r.R)(e,a.requestMeta),y.isDev&&(0,r.i)(e,"devRequestTimingInternalsEnd",process.hrtime.bigint());let o="/api/books/offline/route";o=o.replace(/\/index$/,"")||"/";let{instrumentation:s}=await y.ensureInstrumentation(e,{deferSpans:!0});return y.traceRequest(e,{tracer:(0,n.v)(),spanName:`${e.method||"GET"} ${o}`,httpTarget:e.url,instrumentation:s},(r,n)=>T(e,t,a,o,!1,r,n))}async function T(e,t,o,v,k,R,P){let T=await y.prepare(e,t,{srcPage:v,multiZoneDraftMode:k});if(!T)return t.statusCode=400,t.end("Bad Request"),null==o.waitUntil||o.waitUntil.call(o,Promise.resolve()),null;let{buildId:x,deploymentId:M,params:E,nextConfig:S,parsedUrl:A,isDraftMode:C,prerenderManifest:H,routerServerContext:I,isOnDemandRevalidate:O,revalidateOnlyGenerated:U,resolvedPathname:q,clientReferenceManifest:G,serverActionsManifest:B,previewProps:j}=T,N=(0,i.f)(v),F=!!H.routes[q]&&(y.isDev||(0,m.f)(q,y.cacheOwner,H.routes[q])),D=!!(H.dynamicRoutes[N]||F),L=async()=>((null==I?void 0:I.render404)?await I.render404(e,t,A,!1):t.end("This page could not be found"),null);if(D&&!C){let e=H.dynamicRoutes[N];if(e&&!1===e.fallback&&!F){if(S.adapterPath)return await L();throw new g.NoFallbackError}}let z=null;!D||y.isDev||C||(z="/index"===(z=q)?"/":z),B&&G&&(0,s.f)({page:v,clientReferenceManifest:G,serverActionsManifest:B});let _=e.method||"GET",W=(0,n.v)(),K=!!(null==I?void 0:I.isWrappedByNextServer),$=!!(0,r.w)(e,"minimalMode"),J=(0,r.w)(e,"incrementalCache")||await y.getIncrementalCache(e,S,j,H,$);null==J||J.resetRequestCache(),globalThis.__incrementalCache=J;let V={params:E,previewProps:j,renderOpts:{experimental:{authInterrupts:!!S.experimental.authInterrupts,useCacheTimeout:S.experimental.useCacheTimeout,durableUseCacheEntries:!!S.experimental.durableUseCacheEntries},cacheComponents:!!S.cacheComponents,validationLevel:S.experimental.instantInsights.validationLevel,isDraftMode:C,incrementalCache:J,hmrRefreshHash:(0,r.w)(e,"hmrRefreshHash"),cacheLifeProfiles:S.cacheLife,staticPageGenerationTimeout:S.staticPageGenerationTimeout,waitUntil:o.waitUntil,onClose:e=>{t.on("close",e)},onAfterTaskError:void 0},sharedContext:{buildId:x,deploymentId:M}},Q=new h.x(e),Y=new h.e(t),X=d.k.fromNodeNextRequest(Q,(0,d.t)(t)),Z=async({previousCacheEntry:a})=>{try{if(!$&&O&&U&&!a)return t.statusCode=404,t.setHeader("x-nextjs-cache","REVALIDATED"),t.end("This page could not be found"),null;let r=null===z?await y.handle(X,V):await y.prerender(X,V);e.fetchMetrics=V.renderOpts.fetchMetrics;let n=V.renderOpts.pendingWaitUntil;n&&o.waitUntil&&(o.waitUntil(n),n=void 0);let s=V.renderOpts.collectedTags;if(!D)return await (0,c.f)(Q,Y,r,n),null;{let e=await r.blob(),t=(0,w.S)(r.headers);s&&(t[p.M]=s),!t["content-type"]&&e.type&&(t["content-type"]=e.type);let a=void 0!==V.renderOpts.collectedRevalidate&&!(V.renderOpts.collectedRevalidate>=p.Q)&&V.renderOpts.collectedRevalidate,o=void 0===V.renderOpts.collectedExpire||V.renderOpts.collectedExpire>=p.Q?!1!==a&&a>0?S.expireTime:void 0:V.renderOpts.collectedExpire;return{value:{kind:b.x.APP_ROUTE,status:r.status,body:Buffer.from(await e.arrayBuffer()),headers:t},cacheControl:{revalidate:a,expire:o}}}}catch(t){throw(null==a?void 0:a.isStale)&&await y.onRequestError(e,t,{routerKind:"App Router",routePath:v,routeType:"route",revalidateReason:(0,u.f)({isStaticGeneration:null!==z,isOnDemandRevalidate:O})},!1,I),t}},ee=async r=>{try{var s,i;let r=await y.handleResponse({req:e,nextConfig:S,cacheKey:z,routeKind:a.f.APP_ROUTE,isFallback:!1,previewProps:j,prerenderManifest:H,isRoutePPREnabled:!1,isOnDemandRevalidate:O,revalidateOnlyGenerated:U,responseGenerator:Z,waitUntil:o.waitUntil,isMinimalMode:$});if(null!==r&&"error"in r)throw r.error;if(!D)return;if((null==r||null==(s=r.value)?void 0:s.kind)!==b.x.APP_ROUTE)throw Error(`Invariant: app-route received invalid cache entry ${null==r||null==(i=r.value)?void 0:i.kind}`);$||t.setHeader("x-nextjs-cache",O?"REVALIDATED":r.isMiss?"MISS":r.isStale?"STALE":"HIT"),C&&t.setHeader("Cache-Control","private, no-cache, no-store, max-age=0, must-revalidate");let n=(0,w.G)(r.value.headers);$&&D||n.delete(p.M),!r.cacheControl||t.getHeader("Cache-Control")||n.get("Cache-Control")||n.set("Cache-Control",(0,f.f)(r.cacheControl)),await (0,c.f)(Q,Y,new Response(r.value.body,{headers:n,status:r.value.status||200}));return}catch(a){if(a instanceof g.NoFallbackError||await y.onRequestError(e,a,{routerKind:"App Router",routePath:N,routeType:"route",revalidateReason:(0,u.f)({isStaticGeneration:null!==z,isOnDemandRevalidate:O})},!1,I),D)throw a;if(t.headersSent){if(r){let e=a instanceof Error?a:Error("Unknown app route error");r.recordException(e),r.setStatus({code:n.J.ERROR,message:e.message}),r.setAttribute("error.type",e.name)}t.writableEnded||t.destroyed||t.end()}else await (0,c.f)(Q,Y,new Response(null,{status:500}));return}finally{(()=>{if(!r)return;let e=t.statusCode;r.setAttributes({"http.status_code":e,"next.rsc":!1}),e&&e>=500&&(r.setStatus({code:n.J.ERROR}),r.setAttribute("error.type",e.toString()));let a=W.getRootSpanAttributes();if(!a)return;if(a.get("next.span_type")!==l.q.handleRequest)return console.warn(`Unexpected root span type '${a.get("next.span_type")}'. Please report this Next.js issue https://github.com/vercel/next.js`);let o=a.get("next.route")||N,s=`${_} ${o}`;r.setAttributes({"next.route":o,"http.route":o,"next.span_name":s}),r.updateName(s),P&&P!==r&&(P.setAttribute("http.route",o),P.updateName(s))})()}};K||void 0===e.url||null==R||R.setAttribute("http.target",e.url),await ee(R)}e.s(["handler",0,P,"patchFetch",0,function(){return(0,o.f)({workAsyncStorage:v,workUnitAsyncStorage:k})},"routeModule",0,y,"serverHooks",0,R,"workAsyncStorage",0,v,"workUnitAsyncStorage",0,k])},95998,e=>{"use strict";let t=[{id:14838,title:"The Tale of Peter Rabbit",author:"Beatrix Potter",sourceUrl:"https://www.gutenberg.org/ebooks/14838",text:`THE TALE OF PETER RABBIT

by Beatrix Potter

Once upon a time there were four little Rabbits, and their names were—Flopsy, Mopsy, Cotton-tail, and Peter.

They lived with their Mother in a sand-bank, underneath the root of a very big fir-tree.

“Now, my dears,” said old Mrs. Rabbit one morning, “you may go into the fields or down the lane, but don’t go into Mr. McGregor’s garden: your Father had an accident there; he was put in a pie by Mrs. McGregor.”

“Now run along, and don’t get into mischief. I am going out.”

Then old Mrs. Rabbit took a basket and her umbrella, and went through the wood to the baker’s. She bought a loaf of brown bread and five currant buns.

Flopsy, Mopsy, and Cotton-tail, who were good little bunnies, went down the lane to gather blackberries.

But Peter, who was very naughty, ran straight away to Mr. McGregor’s garden, and squeezed under the gate!

First he ate some lettuces and some French beans; and then he ate some radishes.

And then, feeling rather sick, he went to look for some parsley.

But round the end of a cucumber frame, whom should he meet but Mr. McGregor!

Mr. McGregor was on his hands and knees planting out young cabbages, but he jumped up and ran after Peter, waving a rake and calling out, “Stop thief!”

Peter was most dreadfully frightened; he rushed all over the garden, for he had forgotten the way back to the gate. He lost one of his shoes among the cabbages, and the other shoe amongst the potatoes.

After losing them, he ran on four legs and went faster, so that I think he might have got away altogether if he had not unfortunately run into a gooseberry net, and got caught by the large buttons on his jacket. It was a blue jacket with brass buttons, quite new.

Peter gave himself up for lost, and shed big tears; but his sobs were overheard by some friendly sparrows, who flew to him in great excitement, and implored him to exert himself.

Mr. McGregor came up with a sieve, which he intended to pop upon the top of Peter; but Peter wriggled out just in time, leaving his jacket behind him.

And rushed into the tool-shed, and jumped into a can. It would have been a beautiful thing to hide in, if it had not had so much water in it.

Mr. McGregor was quite sure that Peter was somewhere in the tool-shed, perhaps hidden underneath a flower-pot. He began to turn them over carefully, looking under each.

Presently Peter sneezed—“Kertyschoo!” Mr. McGregor was after him in no time.

And tried to put his foot upon Peter, who jumped out of a window, upsetting three plants. The window was too small for Mr. McGregor, and he was tired of running after Peter. He went back to his work.

Peter sat down to rest; he was out of breath and trembling with fright, and he had not the least idea which way to go. Also he was very damp with sitting in that can.

After a time he began to wander about, going lippity—lippity—not very fast, and looking all around.

He found a door in a wall; but it was locked, and there was no room for a fat little rabbit to squeeze underneath.

An old mouse was running in and out over the stone doorstep, carrying peas and beans to her family in the wood. Peter asked her the way to the gate, but she had such a large pea in her mouth that she could not answer. She only shook her head at him. Peter began to cry.

Then he tried to find his way straight across the garden, but he became more and more puzzled.

Presently, he came to a pond where Mr. McGregor filled his water-cans. A white cat was staring at some gold-fish; she sat very, very still, but now and then the tip of her tail twitched as if it were alive. Peter thought it best to go away without speaking to her; he had heard about cats from his cousin, little Benjamin Bunny.

He went back towards the tool-shed, but suddenly, quite close to him, he heard the noise of a hoe—scr-r-ritch, scratch, scratch, scritch. Peter scuttered underneath the bushes. But presently, as nothing happened, he came out, and climbed upon a wheelbarrow, and peeped over.

The first thing he saw was Mr. McGregor hoeing onions. His back was turned towards Peter, and beyond him was the gate!

Peter got down very quietly off the wheelbarrow, and started running as fast as he could run, along a straight walk behind some black-currant bushes.

Mr. McGregor caught sight of him at the corner, but Peter did not care. He slipped underneath the gate, and was safe at last in the wood outside the garden.

Mr. McGregor hung up the little jacket and the shoes for a scare-crow to frighten the blackbirds.

Peter never stopped running or looked behind him till he got home to the big fir-tree.

He was so tired that he flopped down upon the nice soft sand on the floor of the rabbit-hole, and shut his eyes. His mother was busy cooking; she wondered what he had done with his clothes. It was the second little jacket and pair of shoes that Peter had lost in a fortnight!

I am sorry to say that Peter was not very well during the evening.

His mother put him to bed, and made some camomile tea; and she gave a dose of it to Peter!

“One table-spoonful to be taken at bed-time.”

But Flopsy, Mopsy, and Cotton-tail had bread and milk and blackberries for supper.

THE END`},{id:900002,title:"The Story of an Hour",author:"Kate Chopin",sourceUrl:"https://www.gutenberg.org/ebooks/160",text:`THE STORY OF AN HOUR

by Kate Chopin

Knowing that Mrs. Mallard was afflicted with a heart trouble, great care was taken to break to her as gently as possible the news of her husband’s death.

It was her sister Josephine who told her, in broken sentences; veiled hints that revealed in half concealing.

Her husband’s friend Richards was there, too, near her. It was he who had been in the newspaper office when intelligence of the railroad disaster was received, with Brently Mallard’s name leading the list of “killed.” He had only taken the time to assure himself of its truth by a second telegram, and had hastened to forestall any less careful, less tender friend in bearing the sad message.

She did not hear the story as many women have heard the same, with a paralyzed inability to accept its significance. She wept at once, with sudden, wild abandonment, in her sister’s arms. When the storm of grief had spent itself she went away to her room alone. She would have no one follow her.

There stood, facing the open window, a comfortable, roomy armchair. Into this she sank, pressed down by a physical exhaustion that haunted her body and seemed to reach into her soul.

She could see in the open square before her house the tops of trees that were all aquiver with the new spring life. The delicious breath of rain was in the air. In the street below a peddler was crying his wares. The notes of a distant song which some one was singing reached her faintly, and countless sparrows were twittering in the eaves.

There were patches of blue sky showing here and there through the clouds that had met and piled one above the other in the west facing her window.

She sat with her head thrown back upon the cushion of the chair, quite motionless, except when a sob came up into her throat and shook her, as a child who has cried itself to sleep continues to sob in its dreams.

She was young, with a fair, calm face, whose lines bespoke repression and even a certain strength. But now there was a dull stare in her eyes, whose gaze was fixed away off yonder on one of those patches of blue sky. It was not a glance of reflection, but rather indicated a suspension of intelligent thought.

There was something coming to her and she was waiting for it, fearfully. What was it? She did not know; it was too subtle and elusive to name. But she felt it, creeping out of the sky, reaching toward her through the sounds, the scents, the color that filled the air.

Now her bosom rose and fell tumultuously. She was beginning to recognize this thing that was approaching to possess her, and she was striving to beat it back with her will—as powerless as her two white slender hands would have been.

When she abandoned herself a little whispered word escaped her slightly parted lips. She said it over and over under her breath: “free, free, free!” The vacant stare and the look of terror that had followed it went from her eyes. They stayed keen and bright. Her pulses beat fast, and the coursing blood warmed and relaxed every inch of her body.

She did not stop to ask if it were or were not a monstrous joy that held her. A clear and exalted perception enabled her to dismiss the suggestion as trivial.

She knew that she would weep again when she saw the kind, tender hands folded in death; the face that had never looked save with love upon her, fixed and gray and dead. But she saw beyond that bitter moment a long procession of years to come that would belong to her absolutely. And she opened and spread her arms out to them in welcome.

There would be no one to live for during those coming years; she would live for herself. There would be no powerful will bending hers in that blind persistence with which men and women believe they have a right to impose a private will upon a fellow-creature. A kind intention or a cruel intention made the act seem no less a crime as she looked upon it in that brief moment of illumination.

And yet she had loved him—sometimes. Often she had not. What did it matter! What could love, the unsolved mystery, count for in the face of this possession of self-assertion which she suddenly recognized as the strongest impulse of her being!

“Free! Body and soul free!” she kept whispering.

Josephine was kneeling before the closed door with her lips to the keyhole, imploring for admission. “Louise, open the door! I beg; open the door—you will make yourself ill. What are you doing, Louise? For heaven’s sake open the door.”

“Go away. I am not making myself ill.” No; she was drinking in a very elixir of life through that open window.

Her fancy was running riot along those days ahead of her. Spring days, and summer days, and all sorts of days that would be her own. She breathed a quick prayer that life might be long. It was only yesterday she had thought with a shudder that life might be long.

She arose at length and opened the door to her sister’s importunities. There was a feverish triumph in her eyes, and she carried herself unwittingly like a goddess of Victory. She clasped her sister’s waist, and together they descended the stairs. Richards stood waiting for them at the bottom.

Some one was opening the front door with a latchkey. It was Brently Mallard who entered, a little travel-stained, composedly carrying his grip-sack and umbrella. He had been far from the scene of the accident, and did not even know there had been one. He stood amazed at Josephine’s piercing cry; at Richards’ quick motion to screen him from the view of his wife.

But Richards was too late.

When the doctors came they said she had died of heart disease—of joy that kills.

THE END`}];async function a(e){let a=Number(new URL(e.url).searchParams.get("id")),o=t.find(e=>e.id===a);return o?Response.json({text:o.text,title:o.title,author:o.author,sourceUrl:o.sourceUrl,format:"text",offline:!0}):Response.json({error:"This offline edition is not available."},{status:404})}e.s(["GET",0,a,"dynamic",0,"force-dynamic"],95998)}];

//# sourceMappingURL=_0w-sb41f9hxy6._.js.map