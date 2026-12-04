p='app/layout.tsx'
s=open(p).read()
a='<ClerkProvider dynamic localization={{signIn:{start:{title:"Sign in to HOTELSVENDORS",titleCombined:"Sign in to HOTELSVENDORS"}},signUp:{start:{title:"Join HOTELSVENDORS",titleCombined:"Join HOTELSVENDORS"}}}}>'
s2=s.replace(a,'').replace('</ClerkProvider>','')
assert s2!=s, 'layout anchor miss'
open(p,'w').write(s2)
q='proxy.ts'
s=open(q).read()
anchor='export default async function proxy(request: NextRequest, event: NextFetchEvent) {'
assert anchor in s, 'proxy anchor miss'
if 'NextResponse' not in s:
    ok=False
    for pat in ['NextFetchEvent } from "next/server"', "NextFetchEvent } from 'next/server'"]:
        if pat in s:
            s=s.replace(pat, pat.replace('NextFetchEvent }','NextFetchEvent, NextResponse }')); ok=True; break
    assert ok, 'no next/server import anchor'
s=s.replace(anchor, anchor+'\n  if (process.env.FP_SHOTS === "1") return NextResponse.next();',1)
open(q,'w').write(s)
print('PATCHED')
