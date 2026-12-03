// Registration of the supplied artistic GLB to geographic province geometry.
// Control points pair geographic outline landmarks with model landmarks in a
// top-down 800x1280 working view (20px margin). No province is snapped to a mesh vertex.
export const landmarks=[
 ["Phang Nga interior",118.17676512018367,1004.7458131320241,252,1064],
 ["Phuket interior",110.66525106852434,1063.746731817095,254,1116],
 ["Songkhla interior",315.8072582602636,1161.7282119830847,435,1169],
 ['Mae Sai',270,30,260,30],['Chiang Saen',306,50,290,59],['Chiang Khong',305,96,291,109],
 ['Northwest Chiang Rai',215,32,203,40],['Fang',174,57,166,72],['Pai border',94,77,91,102],
 ['Mae Hong Son west',53,143,55,166],['Mae Sariang',40,221,45,285],['West Tak',144,350,150,409],
 ['Nan north',372,96,343,99],['Nan east',371,177,360,195],['Uttaradit east',345,256,351,286],
 ['Loei west',365,267,366,305],['Loei north',452,207,443,215],['Nong Khai',505,242,506,252],
 ['Bueng Kan north',562,188,562,182],['Nakhon Phanom',690,277,686,278],['Mukdahan',699,344,697,353],
 ['Ubon east',778,429,775,477],['Ubon south',722,537,741,552],['Sisaket border',661,530,676,546],
 ['Surin border',612,528,612,557],['Sa Kaeo border',499,567,519,645],['Chanthaburi east',488,660,525,745],
 ['Trat coast',529,751,590,799],['Rayong coast',428,674,472,733],['Chonburi coast',346,667,397,739],
 ['Bangkok gulf',316,601,355,674],['Samut Sakhon coast',288,601,333,675],['Phetchaburi coast',269,651,317,747],
 ['Prachuap coast',216,795,302,899],['Kanchanaburi west',107,450,131,540],['Ratchaburi west',181,575,204,663],
 ['Ranong west',147,835,233,919],['Chumphon coast',194,870,302,969],['Surat coast',243,956,348,1008],
 ['Phang Nga west',101,988,228,1051],['Phuket south',117,1076,254,1131],['Krabi coast',167,1072,280,1116],
 ['Nakhon coast',289,1064,409,1113],['Songkhla coast',334,1143,440,1140],['Satun west',250,1175,364,1186],
 ['Yala south',360,1255,462,1254],['Narathiwat east',448,1214,549,1206],['Pattani coast',388,1159,491,1159]
];
const radial=r2=>r2>0?r2*Math.log(r2):0;
function solve(matrix,rhs){const a=matrix.map((r,i)=>[...r,rhs[i]]),n=a.length;for(let col=0;col<n;col++){let pivot=col;for(let r=col+1;r<n;r++)if(Math.abs(a[r][col])>Math.abs(a[pivot][col]))pivot=r;if(Math.abs(a[pivot][col])<1e-12)throw Error('Invalid map registration');[a[col],a[pivot]]=[a[pivot],a[col]];const scale=a[col][col];for(let k=col;k<=n;k++)a[col][k]/=scale;for(let r=0;r<n;r++){if(r===col)continue;const factor=a[r][col];for(let k=col;k<=n;k++)a[r][k]-=factor*a[col][k];}}return a.map(r=>r[n]);}
const controls=landmarks.map(([,x,y,u,v])=>({x:(x-20)/760,y:(y-20)/1240,u:(u-20)/760,v:(v-20)/1240})),n=controls.length;
const matrix=Array.from({length:n+3},()=>Array(n+3).fill(0));for(let i=0;i<n;i++){for(let j=0;j<n;j++)matrix[i][j]=radial((controls[i].x-controls[j].x)**2+(controls[i].y-controls[j].y)**2);matrix[i][n]=matrix[n][i]=1;matrix[i][n+1]=matrix[n+1][i]=controls[i].x;matrix[i][n+2]=matrix[n+2][i]=controls[i].y;}
const cx=solve(matrix,[...controls.map(p=>p.u),0,0,0]),cy=solve(matrix,[...controls.map(p=>p.v),0,0,0]);
export function registerNormalized(x,y){let u=cx[n]+cx[n+1]*x+cx[n+2]*y,v=cy[n]+cy[n+1]*x+cy[n+2]*y;for(let i=0;i<n;i++){const k=radial((x-controls[i].x)**2+(y-controls[i].y)**2);u+=cx[i]*k;v+=cy[i]*k;}return {u,v};}
export function registeredModelPoint({lon,lat},geo,bounds){const {u,v}=registerNormalized((lon-geo.minLon)/(geo.maxLon-geo.minLon),(geo.maxLat-lat)/(geo.maxLat-geo.minLat));return {x:bounds.minX+u*(bounds.maxX-bounds.minX),z:bounds.minZ+v*(bounds.maxZ-bounds.minZ)};}
export function registeredRing(ring,geo,bounds){return ring.map(([lon,lat])=>registeredModelPoint({lon,lat},geo,bounds));}
