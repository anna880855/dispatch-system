import { useState } from 'react';
import { useApp } from '../AppContext';
import { today, REGIONS, CODE_TYPES, ROTATING_CODES, REJECT_REASONS, REFERRAL_REASONS, genId } from '../utils/helpers';
import { Card, PageHeader, FormField, Input, Select, BtnPrimary, BtnSecondary, BtnSmall, Alert, C, MultiSelect } from '../components/UI';

function initCodeRow() {
  return {
    id: genId(),
    codeType: '', isRotating: false, unit: '', units: [],
    da01Count: 1, status: '承接',
    rejectReason: '', rejectReasonOther: '',
    referralReason: '', referralReasonOther: '',
  };
}

function getRotUnits(units, region, code, startIdx, count) {
  const list = units.rotating?.[region]?.[code] || [];
  if (!list.length) return [];
  return Array.from({ length: count }, (_, i) => list[(startIdx + i) % list.length]);
}

function CodeRow({ row, index, region, units, getCurrentRotUnit, onChange, onRemove }) {
  const isRotatingCode = ROTATING_CODES.includes(row.codeType);
  const isDA01 = row.codeType === 'DA01';
  const rotInfo = row.isRotating && region && row.codeType ? getCurrentRotUnit(region, row.codeType) : null;
  const da01Units = row.isRotating && isDA01 && rotInfo
    ? getRotUnits(units, region, row.codeType, rotInfo.index, row.da01Count)
    : [];

  function getUnitList() {
    if (!row.codeType) return [];
    if (row.isRotating && ROTATING_CODES.includes(row.codeType)) {
      return units.rotating?.[region]?.[row.codeType] || [];
    }
    return units.nonRotating?.[row.codeType] || [];
  }
  const unitList = getUnitList();

  function set(k, v) { onChange({ ...row, [k]: v }); }

  function setCode(v) {
    onChange({ ...row, codeType: v, isRotating: false, unit: '', units: [], da01Count: 1, referralReason: '', rejectReason: '' });
  }
  function setRotating(v) {
    const rot = v && region && row.codeType ? getCurrentRotUnit(region, row.codeType) : null;
    onChange({ ...row, isRotating: v, unit: rot ? rot.unit : '', units: [], da01Count: 1 });
  }

  return (
    <div style={{ background: C.bg, borderRadius: 14, padding: '18px 20px', border: `1px solid ${C.border}`, marginBottom: 12, position: 'relative' }}>
      {/* 行號 + 刪除 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <span style={{ background: C.primary, color: '#fff', borderRadius: 20, padding: '2px 10px', fontSize: 12, fontWeight: 600 }}>
          碼別 {index + 1}
        </span>
        <button onClick={onRemove} style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', fontSize: 18, padding: 4 }}>✕</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 20px' }}>
        {/* 碼別 */}
        <FormField label="服務碼別" required>
          <Select value={row.codeType} onChange={e => setCode(e.target.value)}>
            <option value="">請選擇</option>
            {CODE_TYPES.map(c => <option key={c} value={c}>{c}{ROTATING_CODES.includes(c) ? '（可輪派）' : ''}</option>)}
          </Select>
        </FormField>

        {/* 承接狀態 */}
        <FormField label="承接狀態">
          <Select value={row.status} onChange={e => set('status', e.target.value)}>
            <option>承接</option><option>不承接</option>
          </Select>
        </FormField>

        {/* 輪派選項 */}
        {isRotatingCode && (
          <FormField label="是否為輪派">
            <div style={{ display: 'flex', gap: 16, paddingTop: 8 }}>
              {[{ v: false, l: '非輪派' }, { v: true, l: '輪派' }].map(opt => (
                <label key={opt.l} style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13 }}>
                  <input type="radio" checked={row.isRotating === opt.v} onChange={() => setRotating(opt.v)} />
                  {opt.l}
                </label>
              ))}
            </div>
          </FormField>
        )}

        {/* DA01 派出幾間 */}
        {row.isRotating && isDA01 && (
          <FormField label="本次派出幾間">
            <div style={{ display: 'flex', gap: 8 }}>
              {[1, 2, 3].map(n => (
                <button key={n} onClick={() => set('da01Count', n)}
                  style={{ flex: 1, padding: '7px', borderRadius: 8, border: `2px solid ${row.da01Count === n ? C.primary : C.border}`, background: row.da01Count === n ? C.primaryL : C.card, color: row.da01Count === n ? C.primaryH : C.text, fontWeight: row.da01Count === n ? 600 : 400, cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' }}>
                  {n} 間
                </button>
              ))}
            </div>
          </FormField>
        )}

        {/* 不承接原因 */}
        {row.status === '不承接' && (
          <FormField label="不承接原因">
            <Select value={row.rejectReason} onChange={e => { set('rejectReason', e.target.value); set('rejectReasonOther', ''); }}>
              <option value="">請選擇</option>
              {(REJECT_REASONS[row.codeType] || REJECT_REASONS.BA).map(o => <option key={o}>{o}</option>)}
            </Select>
            {row.rejectReason === '其他' && (
              <Input style={{ marginTop: 6 }} value={row.rejectReasonOther} onChange={e => set('rejectReasonOther', e.target.value)} placeholder="請說明原因" />
            )}
          </FormField>
        )}

        {/* 非輪派派案原因 */}
        {!row.isRotating && row.codeType && ROTATING_CODES.includes(row.codeType) && (
          <FormField label="派案原因" required>
            <Select value={row.referralReason} onChange={e => { set('referralReason', e.target.value); set('referralReasonOther', ''); }}>
              <option value="">請選擇</option>
              {REFERRAL_REASONS.map(o => <option key={o}>{o}</option>)}
            </Select>
            {row.referralReason === '其他' && (
              <Input style={{ marginTop: 6 }} value={row.referralReasonOther} onChange={e => set('referralReasonOther', e.target.value)} placeholder="請說明原因" />
            )}
          </FormField>
        )}

        {/* 派案單位 */}
        <FormField label={row.isRotating ? '派案單位（輪派自動帶入）' : unitList.length > 0 ? '派案單位（可多選）' : '派案單位'} fullWidth>
          {row.isRotating ? (
            rotInfo ? (
              <div style={{ background: C.warningL, borderRadius: 10, padding: '12px 16px', border: '1px solid #e8d5a0' }}>
                <div style={{ fontWeight: 600, color: C.warning, fontSize: 12, marginBottom: 8 }}>
                  🔄 第 {rotInfo.index + 1} 號起，共派 {isDA01 ? row.da01Count : 1} 間
                </div>
                {(isDA01 ? da01Units : [rotInfo.unit]).map((u, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ background: C.warning, color: '#fff', borderRadius: 5, padding: '1px 6px', fontSize: 10, fontWeight: 700 }}>
                      {rotInfo.index + i + 1}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 500 }}>{u}</span>
                  </div>
                ))}
              </div>
            ) : <div style={{ color: C.muted, fontSize: 13 }}>⚠️ 尚未設定輪派清單</div>
          ) : unitList.length > 0 ? (
            <MultiSelect options={unitList} selected={row.units} onChange={v => set('units', v)} placeholder="輸入關鍵字篩選單位" />
          ) : (
            <Input value={row.unit} onChange={e => set('unit', e.target.value)} placeholder={row.codeType ? '直接輸入單位名稱' : '請先選擇碼別'} />
          )}
        </FormField>
      </div>
    </div>
  );
}

export default function BatchCase({ setPage }) {
  const { currentUser, users, units, addCase, advanceRotation, getCurrentRotUnit, rotationIndex, fetchRotationState } = useApp();
  const isManager = currentUser?.role === 'manager';
  const managers = users.filter(u => u.role === 'manager');

  const [base, setBase] = useState({
    referralDate: today(),
    clientName: '',
    managerId: isManager ? currentUser.id : '',
    region: isManager ? currentUser.region : '',
    caseType: '新案',
  });
  const [rows, setRows] = useState([initCodeRow()]);
  const [msg, setMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  function setBase_(k, v) { setBase(f => ({ ...f, [k]: v })); }
  function updateRow(idx, newRow) { setRows(rs => rs.map((r, i) => i === idx ? newRow : r)); }
  function addRow() { setRows(rs => [...rs, initCodeRow()]); }
  function removeRow(idx) { if (rows.length === 1) return; setRows(rs => rs.filter((_, i) => i !== idx)); }

  async function handleSubmit() {
    if (!base.clientName.trim() || !base.managerId || !base.region) {
      setMsg({ type: 'error', text: '請填寫個案姓名、個管人員、服務區域' }); return;
    }
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!r.codeType) { setMsg({ type: 'error', text: `碼別 ${i + 1}：請選擇服務碼別` }); return; }
      if (!r.isRotating && ROTATING_CODES.includes(r.codeType) && !r.referralReason) {
        setMsg({ type: 'error', text: `碼別 ${i + 1}：請選擇派案原因` }); return;
      }
    }

    setSaving(true);

    // 送出前重新讀取 Firebase 上的最新輪派進度；若和畫面顯示的不同就停下來讓使用者確認
    const rotKeys = [...new Set(rows.filter(r => r.isRotating && ROTATING_CODES.includes(r.codeType)).map(r => `${base.region}_${r.codeType}`))];
    let work = {};
    let rotUnits = units;
    if (rotKeys.length) {
      let fresh;
      try { fresh = await fetchRotationState(); }
      catch (e) { setMsg({ type: 'error', text: '無法讀取最新輪派名單與進度，請確認網路連線後再送出' }); setSaving(false); return; }
      const listOf = (u, k) => { const [rg, cd] = k.split('_'); return JSON.stringify(u.rotating?.[rg]?.[cd] || []); };
      const changed = rotKeys.filter(k =>
        (fresh.rotationIndex[k] || 0) !== (rotationIndex[k] || 0) || listOf(fresh.units, k) !== listOf(units, k));
      if (changed.length) {
        setMsg({ type: 'error', text: '輪派名單或進度已被更新，畫面已改為目前輪到的單位，請確認後再按一次送出' });
        setSaving(false); return;
      }
      work = { ...fresh.rotationIndex };
      rotUnits = fresh.units;
    }

    try {
      let totalCount = 0;
      for (const row of rows) {
        const isDA01 = row.codeType === 'DA01';
        const rotTimes = isDA01 ? row.da01Count : 1;
        let unitsList = [];
        if (row.isRotating) {
          // 依剛讀到的最新進度決定單位；同一次送出有多列同碼別時依序往下
          const key = `${base.region}_${row.codeType}`;
          const len = (rotUnits.rotating?.[base.region]?.[row.codeType] || []).length;
          const startIdx = len ? (work[key] || 0) % len : 0;
          unitsList = getRotUnits(rotUnits, base.region, row.codeType, startIdx, rotTimes);
          work[key] = startIdx + rotTimes;
        } else {
          unitsList = row.units.length > 0 ? row.units : row.unit ? [row.unit] : [''];
        }

        let finalReferral = row.referralReason === '其他' && row.referralReasonOther ? `其他：${row.referralReasonOther}` : row.referralReason;
        let finalReject = row.rejectReason === '其他' && row.rejectReasonOther ? `其他：${row.rejectReasonOther}` : row.rejectReason;

        for (const u of unitsList) {
          await addCase({
            ...base, codeType: row.codeType, isRotating: row.isRotating,
            unit: u, status: row.status, caseType: base.caseType,
            referralReason: finalReferral, rejectReason: finalReject,
          });
          totalCount++;
        }

        if (row.isRotating && ROTATING_CODES.includes(row.codeType)) {
          await advanceRotation(base.region, row.codeType, rotTimes);
        }
      }

      setMsg({ type: 'success', text: `✓ 已成功建立 ${totalCount} 筆派案紀錄！` });
      setBase({ referralDate: today(), clientName: '', managerId: isManager ? currentUser.id : '', region: isManager ? currentUser.region : '', caseType: '新案' });
      setRows([initCodeRow()]);
    } catch (e) {
      setMsg({ type: 'error', text: `儲存失敗：${e.message}` });
    }
    setSaving(false);
  }

  return (
    <div>
      <PageHeader title="批次派案" subtitle="填一次個案資料，一次新增多個碼別" />

      {/* 個案基本資料 */}
      <Card style={{ marginBottom: 20 }}>
        <div style={{ fontWeight: 600, fontSize: 14, color: C.text, marginBottom: 16 }}>📋 個案基本資料</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 24px' }}>
          <FormField label="照會日（派案日）" required>
            <Input type="date" value={base.referralDate} onChange={e => setBase_('referralDate', e.target.value)} />
          </FormField>
          <FormField label="個案姓名" required>
            <Input value={base.clientName} onChange={e => setBase_('clientName', e.target.value)} placeholder="請輸入個案姓名" />
          </FormField>
          <FormField label="個管人員" required>
            {isManager ? (
              <div style={{ padding: '9px 12px', background: C.bg, borderRadius: 10, border: `1px solid ${C.border}`, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>👤</span><span style={{ fontWeight: 500 }}>{currentUser.name}</span>
                <span style={{ color: C.muted, fontSize: 11 }}>（已自動帶入）</span>
              </div>
            ) : (
              <Select value={base.managerId} onChange={e => setBase_('managerId', e.target.value)}>
                <option value="">請選擇</option>
                {managers.map(u => <option key={u.id} value={u.id}>{u.name}（{u.region || '—'}區）</option>)}
              </Select>
            )}
          </FormField>
          <FormField label="服務區域" required>
            {isManager ? (
              <div style={{ padding: '9px 12px', background: C.bg, borderRadius: 10, border: `1px solid ${C.border}`, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>📍</span><span style={{ fontWeight: 500 }}>{currentUser.region}區</span>
                <span style={{ color: C.muted, fontSize: 11 }}>（已自動帶入）</span>
              </div>
            ) : (
              <Select value={base.region} onChange={e => setBase_('region', e.target.value)}>
                <option value="">請選擇</option>
                {REGIONS.map(r => <option key={r}>{r}</option>)}
              </Select>
            )}
          </FormField>
          <FormField label="新舊案">
            <Select value={base.caseType} onChange={e => setBase_('caseType', e.target.value)}>
              <option>新案</option><option>舊案</option>
            </Select>
          </FormField>
        </div>
      </Card>

      {/* 碼別列 */}
      <div style={{ fontWeight: 600, fontSize: 14, color: C.text, marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>📌 服務碼別（共 {rows.length} 個）</span>
        <BtnSmall onClick={addRow} style={{ background: C.primary, color: '#fff', border: 'none' }}>＋ 新增碼別</BtnSmall>
      </div>

      {rows.map((row, idx) => (
        <CodeRow
          key={row.id} row={row} index={idx}
          region={base.region} units={units}
          getCurrentRotUnit={getCurrentRotUnit}
          onChange={newRow => updateRow(idx, newRow)}
          onRemove={() => removeRow(idx)}
        />
      ))}

      {msg && <Alert type={msg.type}>{msg.text}</Alert>}

      <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
        <BtnPrimary style={{ flex: 1 }} onClick={handleSubmit} disabled={saving}>
          {saving ? '儲存中…' : `儲存全部派案（${rows.length} 個碼別）`}
        </BtnPrimary>
        <BtnSecondary onClick={() => setPage('cases')}>查看紀錄</BtnSecondary>
      </div>
    </div>
  );
}
