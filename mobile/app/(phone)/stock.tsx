import { useState } from 'react';
import { useRouter } from 'expo-router';
import { HovinApiError } from '../../src/api/hovin';
import { Button, Field, Notice, T } from '../../src/components/ui';
import { Page } from '../../src/screens/surfaces';
import { useLocale } from '../../src/i18n';
import { usePhoneContext } from '../../src/session/usePhone';

export default function StockUpdate() {
  const phone=usePhoneContext();
  const router=useRouter();
  const { t }=useLocale();
  const [sku,setSku]=useState('');
  const [barcode,setBarcode]=useState('');
  const [quantity,setQuantity]=useState('');
  const [unit,setUnit]=useState('unit');
  const [location,setLocation]=useState('main store');
  const [creditPrice,setCreditPrice]=useState('');
  const [cashPrice,setCashPrice]=useState('');
  const [note,setNote]=useState('');
  const [busy,setBusy]=useState(false);
  if (!phone.home?.plan.capabilities.includes('update-stock')) return <Page><Notice>{t('state.error')}</Notice></Page>;
  // Stock updates are a supplier action. A HOTEL actor reaching this screen is a
  // route-tree bug, not a UI convenience — refuse before any write.
  if (phone.home?.account.platformRole !== 'SUPPLIER') return <Page><Notice tone="danger">{t('state.error') as string || 'Only a verified supplier may update stock.'}</Notice></Page>;
  const submit=async()=>{
    const qty=Number(quantity),credit=Number(creditPrice),cash=Number(cashPrice);
    if(!sku.trim()||!Number.isInteger(qty)||qty<0||!Number.isFinite(credit)||credit<=0||!Number.isFinite(cash)||cash<0){setNote('Enter a SKU, whole quantity and both prices.');return;}
    if(Math.round(((credit-cash)/credit)*10000)<800){setNote('Cash price is too close to credit price for the required buffer.');return;}
    setBusy(true);setNote('');
    try {
      const result=await phone.client().updateSupplierStock({sku:sku.trim(),supplierSku:sku.trim(),barcode:barcode.trim()||null,quantity:qty,unitOfMeasure:unit.trim(),location:location.trim(),creditPrice:credit,cashPrice:cash});
      if(result.rejected||result.errors.length){setNote(result.errors.map(error=>error.error).join(', ')||'Stock update was rejected.');return;}
      setNote(`${sku.trim()} updated. ${result.updated?'Existing row updated.':'New stock row created.'}`);
      setQuantity('');
    } catch(error) {setNote(error instanceof HovinApiError?error.code:'Stock update failed.');}
    finally {setBusy(false);}
  };
  return <Page testID="screen-stock-update">
    <T kind="title">Quick stock update</T>
    <T kind="body" tone="muted">Update one item from the phone. The saved row is supplier-scoped and audited.</T>
    <Field label="SKU / supplier SKU" value={sku} onChangeText={setSku} />
    <Field label="Barcode (optional)" value={barcode} onChangeText={setBarcode} />
    <Field label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="number-pad" />
    <Field label="Unit" value={unit} onChangeText={setUnit} />
    <Field label="Location" value={location} onChangeText={setLocation} />
    <Field label="Credit price (EGP)" value={creditPrice} onChangeText={setCreditPrice} keyboardType="decimal-pad" />
    <Field label="Cash price (EGP)" value={cashPrice} onChangeText={setCashPrice} keyboardType="decimal-pad" />
    {note?<Notice tone={note.includes('updated')?undefined:'danger'}>{note}</Notice>:null}
    <Button label={busy?'Saving…':'Save stock update'} onPress={()=>void submit()} disabled={busy} testID="save-stock" />
    <Button label={t('action.back')} tone="quiet" onPress={()=>router.back()} />
  </Page>;
}
