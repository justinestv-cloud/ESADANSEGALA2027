export type SaleItem={id:string,name:string,category:string,unit:string,quantity:number|null,remaining:number|null,loss:number,cost:number|null,price:number|null,notes:string};
export function saleError(s:SaleItem){
 if(!s.name.trim()||!s.unit.trim())return 'Indique le produit et son unité.';
 for(const key of ['quantity','remaining','cost','price'] as const){const v=s[key];if(v!==null&&(!Number.isFinite(v)||v<0))return 'Les quantités et montants doivent être positifs ou nuls.';}
 if(!Number.isFinite(s.loss)||s.loss<0)return 'Les quantités offertes ou perdues doivent être positives ou nulles.';
 if(s.remaining!==null&&s.quantity===null)return 'Renseigne la quantité achetée ou préparée avant le stock restant.';
 if(s.quantity!==null&&(s.remaining??0)+s.loss>s.quantity)return 'Le reste et les quantités offertes ou perdues dépassent la quantité de départ.';
 return '';
}
export function saleFigures(s:SaleItem){
 const sold=s.quantity===null||s.remaining===null?null:Math.round((s.quantity-s.remaining-s.loss)*1000)/1000;
 const revenue=sold===null||s.price===null?null:Math.round(sold*s.price*100)/100;
 return {sold,revenue,margin:revenue===null||s.cost===null?null:Math.round((revenue-s.cost)*100)/100};
}
export const money=(n:number|null)=>n===null?'À renseigner':new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(n);
