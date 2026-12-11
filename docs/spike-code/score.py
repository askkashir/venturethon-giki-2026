import json,glob,re,sys
refs={c['id']:c['ref'] for c in json.load(open('clips.json'))}
def norm(t):
    t=t.replace('‌','').replace('‍','')
    t=re.sub(r'[،۔؟?!,.\-–—:;"“”()\']',' ',t)
    t=t.translate(str.maketrans('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹','01234567890123456789'))
    t=t.replace('ي','ی').replace('ك','ک').replace('ۀ','ہ').replace('ة','ہ').replace('ھ','ھ')
    return re.sub(r'\s+',' ',t.lower()).strip().split(' ') if t.strip() else []
def ed(a,b):
    d=list(range(len(b)+1))
    for i in range(1,len(a)+1):
        p=d[:];d[0]=i
        for j in range(1,len(b)+1): d[j]=min(p[j]+1,d[j-1]+1,p[j-1]+(a[i-1]!=b[j-1]))
    return d[-1]
# expected numbers: list of alternates (substring match on normalised joined text, digits stripped of separators)
N={
's00':[['تین','3'],['پینتالیس سو','4500']],
's01':[['دو','2'],['ساڑھے سات سو','750']],
's02':[['بیس','20'],['آٹھ ہزار','8000']],
's03':[['پندرہ ہزار','15000']],
's04':[['ڈھائی ہزار','اڑھائی ہزار','2500']],
's05':[['دو ہزار تین سو','2300']],
's06':[['چار','4'],['ڈیڑھ سو','150']],
's07':[['ہزار','1000']],
'f00':[['دس ہزار','10000']],
'f01':[['گیارہویں','11']],  # ordinals; range 1000-1300 not counted
'f03':[['انیس سو بیس','1920']],
'f04':[['پندرہ','15'],['انیس سو چالیس','1940']],
'f05':[['چار سو','400'],['گیارہ سو','1100']],
'f06':[['دس','10'],['ساٹھ','60']],
'f07':[['ستر','70'],['سو','100']],
'f08':[['انیس سو ساٹھ','1960']],
'f09':[['پندرہ سو سینتیس','1537']],
'f10':[['آٹھ سو','800']],
}
def jn(t): return ' '.join(norm(t))
for f in sorted(glob.glob('out-*.json')):
    r=json.load(open(f)); 
    for grp,pre in (('shop','s'),('fleurs','f')):
        rs=[x for x in r['res'] if x['id'].startswith(pre)]
        e=sum(ed(norm(refs[x['id']]),norm(x['text'])) for x in rs); n=sum(len(norm(refs[x['id']])) for x in rs)
        nn=0;nc=0
        for x in rs:
            for alts in N.get(x['id'],[]):
                nn+=1; 
                if any(re.search(r'(^| )'+re.escape(a)+r'( |$)',jn(x['text'])) for a in alts): nc+=1
        sec=sum(x['sec'] for x in rs); ms=sum(x['ms'] for x in rs)
        print(f"{f:32s} {grp:6s} WER {100*e/n:5.1f}%  nums {nc}/{nn}  s/clip {ms/1000/len(rs):.2f} RTF {ms/1000/sec:.2f}")
    print('   load',round(r['loadMs']/1000,1),'peakTree',round(r['peakRssMB']),'peakProc',round(r.get('peakProcMB',-1)),'base',round(r['baseRssMB']))
