# Uso: python3 generar_fods.py referencias.fods
# Genera una hoja de cálculo (ODF plana) con las fórmulas de referencia.
import sys, html
filas = []  # (id, descripcion, formula ODF sin 'of:=')
def f(i, d, fo): filas.append((i, d, fo))

# --- 1. FX forward (paridad cubierta) ---
f('fwd_usd', 'EUR/USD spot 1,0850; r EUR 3% Act/360; r USD 4,5% Act/360; 90 días', '1.085*(1+0.045*90/360)/(1+0.03*90/360)')
f('fwd_gbp', 'EUR/GBP spot 0,8500; r EUR 3% Act/360; r GBP 4,75% Act/365; 180 días', '0.85*(1+0.0475*180/365)/(1+0.03*180/360)')
f('fwd_jpy', 'EUR/JPY spot 162,35; r EUR 3% Act/360; r JPY 0,5% Act/365; 90 días', '162.35*(1+0.005*90/365)/(1+0.03*90/360)')
# --- 2. Conversión BCE ---
f('conv_eur_usd', '10.000 EUR a USD con tipo 1,0850', 'ROUND(10000*1.085;2)')
f('conv_usd_eur', '5.000 USD a EUR con tipo 1,0850', 'ROUND(5000/1.085;2)')
f('conv_eur_jpy', '1.000 EUR a JPY con tipo 162,35 (0 decimales)', 'ROUND(1000*162.35;0)')
f('conv_jpy_eur', '250.000 JPY a EUR con tipo 162,35', 'ROUND(250000/162.35;2)')
# --- 3. Préstamos ---
f('fr_cuota_60', 'Francés 100.000; TIN 5% mensual; 60 cuotas', 'PMT(0.05/12;60;-100000)')
f('fr_int_60', 'Francés 100.000; 5%; 60: intereses totales', '-CUMIPMT(0.05/12;60;100000;1;60;0)')
f('fr_pend_12', 'Francés 100.000; 5%; 60: pendiente tras 12 cuotas', '-FV(0.05/12;12;-PMT(0.05/12;60;-100000);100000)')
f('fr_carp_cuota', 'Francés 100.000; 5%; 60 periodos con 6 de carencia parcial: cuota', 'PMT(0.05/12;54;-100000)')
f('fr_carp_int', 'Idem: intereses totales', '6*100000*0.05/12+54*PMT(0.05/12;54;-100000)-100000')
f('fr_cart_cap', 'Francés 100.000; 5%; carencia total 6: capital tras carencia', '100000*(1+0.05/12)^6')
f('fr_cart_cuota', 'Idem: cuota', 'PMT(0.05/12;54;-100000*(1+0.05/12)^6)')
f('fr_cart_int', 'Idem: intereses totales (pagados)', '54*PMT(0.05/12;54;-100000*(1+0.05/12)^6)-100000')
f('al_cuota1', 'Alemán 100.000; 5% mensual; 60: primera cuota', '100000/60+100000*0.05/12')
f('al_int', 'Alemán 100.000; 5%; 60: intereses totales', '0.05/12*100000*(60+1)/2')
f('al_carp_int', 'Alemán 100.000; 5%; 60 con 6 de carencia parcial: intereses totales', '6*100000*0.05/12+0.05/12*100000*(54+1)/2')
f('am_cuota', 'Americano (bullet) 100.000; 5% mensual; 60: cuota de intereses', '100000*0.05/12')
f('am_ultima', 'Americano 100.000; 5%; 60: última cuota (intereses + capital)', '100000*0.05/12+100000')
f('am_int', 'Americano 100.000; 5%; 60: intereses totales', '60*100000*0.05/12')
f('am_cart_int', 'Americano 100.000; 5%; 60 con 6 de carencia total: intereses totales', '54*100000*(1+0.05/12)^6*0.05/12+100000*(1+0.05/12)^6-100000')
f('bce_var_usd', 'Variación tipo BCE (muestra inventada): 1,0850 / 1,0800 - 1', '1.085/1.08-1')
f('bce_var_jpy', 'Variación tipo BCE (muestra inventada): 161,20 / 162,35 - 1', '161.2/162.35-1')
f('mm3_primera', 'Media móvil 3 de la serie de precios: primera (100, 102, 101)', 'AVERAGE(100;102;101)')
f('mm3_ultima', 'Media móvil 3 de la serie de precios: última (105, 104, 108)', 'AVERAGE(105;104;108)')
f('ewma_var', 'EWMA lambda 0,94 de las rentabilidades log de la serie de precios: varianza final', '(0.94*(0.94*(0.94*(0.94*(LN(102/100))^2+0.06*(LN(101/102))^2)+0.06*(LN(105/101))^2)+0.06*(LN(104/105))^2)+0.06*(LN(108/104))^2)')
f('ewma_vol_252', 'EWMA: volatilidad anualizada (raíz de varianza x 252)', 'SQRT(((0.94*(0.94*(0.94*(0.94*(LN(102/100))^2+0.06*(LN(101/102))^2)+0.06*(LN(105/101))^2)+0.06*(LN(104/105))^2)+0.06*(LN(108/104))^2))*252)')
f('correl_xy', 'Correlación de Pearson de dos series inventadas', 'CORREL({0.02;-0.0098;0.0396;-0.0095;0.0385};{0.01;-0.005;0.03;-0.02;0.025})')
f('mdd_q', 'Máximo drawdown de 100, 110, 105, 95, 120, 90, 100', 'MIN(110/MAX(100;110)-1;105/MAX(100;110;105)-1;95/MAX(100;110;105;95)-1;120/MAX(100;110;105;95;120)-1;90/MAX(100;110;105;95;120;90)-1;100/MAX(100;110;105;95;120;90;100)-1)')
f('pct_05', 'PERCENTIL.INC de 10 datos inventados al 5 %', 'PERCENTILE({3;1;4;1;5;9;2;6;5;3};0.05)')
f('pct_95', 'PERCENTIL.INC de 10 datos inventados al 95 %', 'PERCENTILE({3;1;4;1;5;9;2;6;5;3};0.95)')
f('pct_50', 'PERCENTIL.INC de 10 datos inventados al 50 %', 'PERCENTILE({3;1;4;1;5;9;2;6;5;3};0.5)')
f('z_95', 'Normal estándar inversa al 95 % (NORMINV(0,95;0;1))', 'NORMINV(0.95;0;1)')
f('banda_log_inf', 'Banda lognormal: 100 x EXP(0,0002 x 20 - z95 x 0,01 x RAIZ(20))', '100*EXP(0.0002*20-NORMINV(0.95;0;1)*0.01*SQRT(20))')
f('banda_log_sup', 'Banda lognormal: 100 x EXP(0,0002 x 20 + z95 x 0,01 x RAIZ(20))', '100*EXP(0.0002*20+NORMINV(0.95;0;1)*0.01*SQRT(20))')
f('banda_adi_sup', 'Banda aditiva: 2,5 + 0,001 x 12 + z95 x 0,05 x RAIZ(12)', '2.5+0.001*12+NORMINV(0.95;0;1)*0.05*SQRT(12)')
f('mae_ej', 'Error medio absoluto: reales 10, 12, 11, 13 frente a 11, 11, 12, 12', '(ABS(10-11)+ABS(12-11)+ABS(11-12)+ABS(13-12))/4')
f('rmse_ej', 'Raíz del error cuadrático medio: reales 10, 12, 11, 14 frente a 11, 11, 12, 12', 'SQRT(SUMXMY2({10;12;11;14};{11;11;12;12})/4)')
f('esc_fx_actual', 'Escenario: 100.000 USD a 1,0850 USD por EUR', '100000/1.085')
f('esc_fx_menos5', 'Escenario: 100.000 USD con el EUR/USD un 5 % más bajo', '100000/(1.085*0.95)')
f('esc_eur_cuota', 'Escenario Euribor: 150.000, 300 meses, Euribor 2,50 % + 0,80 %', 'PMT((0.025+0.008)/12;300;-150000)')
f('esc_eur_mas100', 'Escenario Euribor: igual con Euribor +100 pb (3,50 %)', 'PMT((0.035+0.008)/12;300;-150000)')
f('fr_trim_cuota', 'Francés 50.000; TIN 6% trimestral; 3 años (12 cuotas)', 'PMT(0.06/4;12;-50000)')
# --- 4. Descuento / confirming ---
f('dto_int', 'Descuento 20.000; 60 días; 6% Act/360: intereses', '20000*0.06*60/360')
f('dto_com', 'Idem: comisión 0,5% (mín. 6)', 'MAX(20000*0.005;6)')
f('dto_efe', 'Idem: efectivo (gastos 3)', '20000-20000*0.06*60/360-MAX(20000*0.005;6)-3')
f('dto_tae', 'Idem: coste efectivo anual (365, compuesto)', '(20000/(20000-20000*0.06*60/360-MAX(20000*0.005;6)-3))^(365/60)-1')
f('dto2_efe', 'Descuento 800; 30 días; 6%; 0,5% mín. 6; gastos 3: efectivo', '800-800*0.06*30/360-MAX(800*0.005;6)-3')
f('dto2_tae', 'Idem: coste efectivo anual', '(800/(800-800*0.06*30/360-MAX(800*0.005;6)-3))^(365/30)-1')
f('conf_efe', 'Confirming 50.000; 90 días; 4,5%; comisión 0,25%; sin gastos: efectivo', '50000-50000*0.045*90/360-50000*0.0025')
f('conf_tae', 'Idem: coste efectivo anual', '(50000/(50000-50000*0.045*90/360-50000*0.0025))^(365/90)-1')
# --- 5. TIN / TAE ---
f('tae_6_12', 'TIN 6% mensual -> TAE', 'EFFECT(0.06;12)')
f('tae_12_12', 'TIN 12% mensual -> TAE', 'EFFECT(0.12;12)')
f('tae_5_4', 'TIN 5% trimestral -> TAE', 'EFFECT(0.05;4)')
f('tin_6_12', 'TAE 6% -> TIN mensual', 'NOMINAL(0.06;12)')
f('tae_com', 'Préstamo 10.000; TIN 6%; 36 meses; comisión apertura 1%: TAE', '(1+RATE(36;-PMT(0.06/12;36;-10000);9900))^12-1')
# --- 7. VAN / TIR ---
f('tir_a', 'TIR de -100; 39; 59; 55; 20', 'IRR({-100;39;59;55;20})')
f('van_a', 'VAN al 10% de -100; 39; 59; 55; 20 (t=0 sin descontar)', 'NPV(0.1;39;59;55;20)-100')
f('tir_b', 'TIR de -1000; 300; 400; 500', 'IRR({-1000;300;400;500})')
f('van_b', 'VAN al 8% de -1000; 300; 400; 500', 'NPV(0.08;300;400;500)-1000')
f('tir_c', 'TIR de -50000 y 6 flujos de 12000', 'IRR({-50000;12000;12000;12000;12000;12000;12000})')
f('tir_d', 'TIR de -1000; 0; 0; 0; 0; 0; 0; 0; 0; 0; 5000', 'IRR({-1000;0;0;0;0;0;0;0;0;0;5000})')
# --- 8. Hipoteca variable ---
f('hip_cuota', 'Hipoteca 200.000; 25 años; Euribor 2,5% + 0,9%: cuota', 'PMT(0.034/12;300;-200000)')
f('hip_pend', 'Idem: pendiente a los 12 meses', '-FV(0.034/12;12;-PMT(0.034/12;300;-200000);200000)')
f('hip_cuota2', 'Idem: revisión con Euribor 2,1% + 0,9%: nueva cuota', 'PMT(0.03/12;288;FV(0.034/12;12;-PMT(0.034/12;300;-200000);200000))')
f('hip6_pend', 'Hipoteca 150.000; 20 años; 3,75%+1%: pendiente a 6 meses', '-FV(0.0475/12;6;-PMT(0.0475/12;240;-150000);150000)')
f('hip6_cuota2', 'Idem: revisión semestral con 3,25%+1%: nueva cuota', 'PMT(0.0425/12;234;FV(0.0475/12;6;-PMT(0.0475/12;240;-150000);150000))')

# --- Contraste con material de estudio externo (fase 1, revisión) ---
f('fwd_libro_12m', 'Forward EUR/USD: spot 1,10; EUR 1,2%; USD 1,8%; 360 días (Act/360 ambas)', '1.1*(1+0.018*360/360)/(1+0.012*360/360)')
f('fwd_libro_3m', 'Forward EUR/USD: spot 1,12; EUR 1%; USD 0,5%; 90 días (Act/360 ambas)', '1.12*(1+0.005*90/360)/(1+0.01*90/360)')
f('cruce_eurchf', 'Tipo cruzado EUR/CHF = EUR/USD 1,0850 x USD/CHF 0,8800', '1.085*0.88')
f('cruce_eurjpy', 'Tipo cruzado EUR/JPY = EUR/USD 1,0850 x USD/JPY 150,00', '1.085*150')
f('cruce_gbpusd_eurgbp', 'Tipo cruzado EUR/GBP = EUR/USD 1,0850 / GBP/USD 1,2700', '1.085/1.27')
f('bidask_usd_a_eur', 'Cliente vende 100.000 USD y compra EUR al ask 1,0852 (EUR/USD 1,0850/1,0852)', 'ROUND(100000/1.0852;2)')
f('bidask_eur_a_usd', 'Cliente vende 100.000 EUR y recibe USD al bid 1,0850', 'ROUND(100000*1.085;2)')
f('bidask_mid', 'Precio medio de 1,0850/1,0852', '(1.085+1.0852)/2')
f('letra_precio', 'Letra del Tesoro: nominal 1.000; 364 días; tipo 2,50% (Act/360, simple)', '1000/(1+0.025*364/360)')
f('macro_deflactor', 'Deflactor del PIB: PIB nominal 1.500 / PIB real 1.400 x 100', '1500/1400*100')
f('macro_inflacion_ipc', 'Inflación interanual: IPC 112,4 / IPC 108,0 - 1', '112.4/108-1')
f('macro_tipo_real', 'Tipo real (Fisher exacta): (1+3,5%)/(1+2,5%) - 1', '(1+0.035)/(1+0.025)-1')
f('macro_poder_compra', 'Poder adquisitivo de 1.000 € tras 3 años al 3% de inflación', '1000/(1+0.03)^3')
f('letra_precio_6m', 'Letra del Tesoro: nominal 1.000; 182 días; tipo 2,25% (Act/360, simple)', '1000/(1+0.0225*182/360)')

# --- Fase 7: empresas (ejemplos inventados, importes redondos) ---
# Análisis de estados financieros: ventas 2.000.000; EBIT 180.000; amortizaciones 70.000;
# gastos financieros 40.000; BN 100.000; deuda CP 150.000 y LP 650.000; caja 120.000;
# FP 900.000; activo 2.400.000; AC 1.000.000; PC 700.000; CFADS 260.000; cuotas 200.000.
f('rat_ebitda', 'EBITDA = EBIT + amortizaciones', '180000+70000')
f('rat_margen_ebitda', 'Margen EBITDA = EBITDA / ventas', '(180000+70000)/2000000')
f('rat_margen_neto', 'Margen neto = BN / ventas', '100000/2000000')
f('rat_crec_ventas', 'Crecimiento de ventas 2.000.000 frente a 1.850.000', '(2000000-1850000)/1850000')
f('rat_dfn', 'DFN = deuda CP + LP - caja', '150000+650000-120000')
f('rat_dfn_ebitda', 'DFN / EBITDA', '(150000+650000-120000)/(180000+70000)')
f('rat_autonomia', 'Autonomía financiera = FP / activo total', '900000/2400000')
f('rat_fm', 'Fondo de maniobra = AC - PC', '1000000-700000')
f('rat_liquidez', 'Ratio de liquidez = AC / PC', '1000000/700000')
f('rat_tes_neta', 'Tesorería neta = caja - deuda CP', '120000-150000')
f('rat_dscr', 'DSCR = CFADS / cuotas', '260000/200000')
f('rat_cobertura', 'Cobertura de intereses = EBITDA / gastos financieros', '(180000+70000)/40000')
f('rat_roe', 'ROE = BN / FP', '100000/900000')
f('rat_roa', 'ROA = BN / activo total', '100000/2400000')
f('rat_tesoreria', 'Tesorería = (disponible 120.000 + inversiones a corto 30.000) / PC 700.000', '(120000+30000)/700000')
f('rat_endeudamiento', 'Endeudamiento = pasivo (2.400.000 - 900.000) / PN 900.000', '(2400000-900000)/900000')
f('rat_solvencia', 'Solvencia = activo 2.400.000 / pasivo (2.400.000 - 900.000)', '2400000/(2400000-900000)')
f('rat_deuda_ebitda', 'Deuda financiera (150.000 + 650.000) / EBITDA 250.000', '(150000+650000)/(180000+70000)')
# Circulante: ventas 2.400.000; compras 1.500.000; coste de ventas 1.600.000; clientes 480.000;
# proveedores 300.000; existencias 250.000; 365 días; saldos con IVA del 21 %.
f('circ_pmc_iva', 'PMC con saldos con IVA 21 %: clientes/1,21/ventas x 365', '480000/1.21/2400000*365')
f('circ_pmp_iva', 'PMP con saldos con IVA 21 %: proveedores/1,21/compras x 365', '300000/1.21/1500000*365')
f('circ_pma', 'PMA = existencias / coste de ventas x 365', '250000/1600000*365')
f('circ_ciclo_caja_iva', 'Ciclo de caja = PMA + PMC - PMP (con IVA)', '250000/1600000*365+480000/1.21/2400000*365-300000/1.21/1500000*365')
f('circ_pmc', 'PMC sin ajuste de IVA', '480000/2400000*365')
f('circ_ciclo_mad', 'Ciclo de maduración sin IVA = PMA + PMC', '250000/1600000*365+480000/2400000*365')
f('circ_nof', 'NOF = existencias + clientes + tesorería 20.000 - proveedores - otros 30.000', '250000+480000+20000-300000-30000')
# Póliza: límite 200.000; 12 meses; saldo medio 120.000; 5 % Act/360 trimestral; apertura 0,5 %;
# estudio 0,25 %; no disponibilidad 0,10 %. Periodo de 365/4 días.
f('pol_int_trim', 'Póliza: intereses por trimestre = 120.000 x 5 % x (365/4)/360', '120000*0.05*(365/4)/360')
f('pol_int', 'Póliza: intereses del año (4 liquidaciones)', '4*120000*0.05*(365/4)/360')
f('pol_nodisp', 'Póliza: no disponibilidad = 80.000 x 0,10 % x (365/4)/360 x 4', '4*80000*0.001*(365/4)/360')
f('pol_total', 'Póliza: coste total = intereses + no disponibilidad + apertura 1.000 + estudio 500', '4*(120000*0.05+80000*0.001)*(365/4)/360+1000+500')
f('pol_tae', 'Póliza: coste efectivo = (1 + TASA(4; -pago trimestral; 120.000 - 1.500; -120.000))^4 - 1', '(1+RATE(4;-(120000*0.05+80000*0.001)*(365/4)/360;120000-1500;-120000))^4-1')
f('pol2_total', 'Póliza mensual Act/365: límite 200.000; saldo 150.000 al 6 %; no disp. 0,15 %; excedido 10.000 al 12 %; apertura 0,5 %: coste total', '12*(150000*0.06+50000*0.0015+10000*0.12)*(365/12)/365+1000')
f('pol2_tae', 'Idem: coste efectivo sobre 160.000 (dispuesto + excedido)', '(1+RATE(12;-(150000*0.06+50000*0.0015+10000*0.12)*(365/12)/365;160000-1000;-160000))^12-1')
# Préstamo con comisiones: 100.000; 5 % mensual; 60 cuotas francés sin carencia; apertura 1 %,
# estudio 0,25 %, gastos 300.
f('pre_com_tae', 'Préstamo francés con comisiones 1.250 y gastos 300: TAE', '(1+RATE(60;-PMT(0.05/12;60;-100000);100000-1250-300))^12-1')
f('pre_com_total', 'Idem: coste financiero total = intereses + 1.550', '-CUMIPMT(0.05/12;60;100000;1;60;0)+1550')
# Factoring: 100.000; anticipo 80 %; 90 días; 5 % Act/360; comisión 0,8 %; estudio 60 x 1 deudor.
f('fac_int', 'Factoring: intereses = 80.000 x 5 % x 90/360', '80000*0.05*90/360')
f('fac_efe', 'Factoring: efectivo = 80.000 - intereses - 800 - 60', '80000-80000*0.05*90/360-800-60')
f('fac_tae', 'Factoring: coste efectivo = (80.000/efectivo)^(365/90) - 1', '(80000/(80000-80000*0.05*90/360-800-60))^(365/90)-1')
# Confirming (cliente pagador): 50.000; comisión 0,10 %; aplazamiento 30 días al 4,5 % Act/360.
f('cnf_int', 'Confirming pagador: intereses de aplazamiento = 50.000 x 4,5 % x 30/360', '50000*0.045*30/360')
f('cnf_tae', 'Confirming pagador: coste efectivo = ((50.000 + intereses)/(50.000 - 50))^(365/30) - 1', '((50000+50000*0.045*30/360)/(50000-50))^(365/30)-1')
# Avales: 100.000; 365 días; 1 % trimestral, mínimo 30; formalización 0,5 %; gastos 50.
f('ava_total', 'Aval 100.000 un año: 4 x MAX(250; 30) + 500 + 50', '4*MAX(100000*0.01/4;30)+100000*0.005+50')
f('ava_anual', 'Idem: % anual equivalente = coste / 100.000 x 365/365', '(4*MAX(100000*0.01/4;30)+100000*0.005+50)/100000*365/365')
f('ava2_total', 'Aval 10.000 a 200 días: CEILING(200 x 4/365) periodos x MAX(25; 30) + 0,5 % + 50', 'CEILING(200*4/365;1)*MAX(10000*0.01/4;30)+10000*0.005+50')
f('ava2_anual', 'Idem: % anual equivalente (base 365)', '(CEILING(200*4/365;1)*MAX(10000*0.01/4;30)+10000*0.005+50)/10000*365/200')

# --- P-035 · RAROC de una operación de crédito (D-070); ejemplos inventados ---
# Préstamo 1.000.000; 5 años; cliente 5,50 %; fondos 3,00 %; apertura 0,50 % (repartida en 5 años);
# costes 0,40 %; PD 1 %; LGD 45 %; ponderación 100 %; capital 11 %; impuesto 25 %; coste de capital 11 %.
f('rar_p_raroc', 'RAROC préstamo = ((5,5%-3%)·1.000.000 + 0,5%·1.000.000/5 − 0,4%·1.000.000 − 1%·45%·1.000.000)·(1−25%) / (1.000.000·100%·11%)',
  '((0.055-0.03)*1000000+0.005*1000000/5-0.004*1000000-0.01*0.45*1000000)*(1-0.25)/(1000000*1*0.11)')
f('rar_p_va', 'Valor añadido préstamo = beneficio − 11% · capital',
  '((0.055-0.03)*1000000+0.005*1000000/5-0.004*1000000-0.01*0.45*1000000)*(1-0.25)-0.11*1000000*1*0.11')
f('rar_p_tmin', 'Tipo mínimo préstamo = 3% + (11%·110.000/(1−25%) − 1.000 + 4.000 + 4.500)/1.000.000',
  '0.03+(0.11*110000/(1-0.25)-0.005*1000000/5+0.004*1000000+0.01*0.45*1000000)/1000000')
f('rar_p_rf', 'RAROC préstamo con el capital remunerado al 2 % (tipo sin riesgo)',
  '((0.055-0.03)*1000000+0.005*1000000/5-0.004*1000000-0.01*0.45*1000000+0.02*110000)*(1-0.25)/110000')
# Póliza: límite 500.000; dispuesto medio 300.000; CCF 50 %; cliente 5,00 %; no disponibilidad 0,15 %.
f('rar_c_raroc', 'RAROC póliza: EAD = 300.000 + 50%·200.000',
  '((0.05-0.03)*300000+0.005*500000/5+0.0015*200000-0.004*500000-0.01*0.45*(300000+0.5*200000))*(1-0.25)/((300000+0.5*200000)*1*0.11)')
f('rar_c_tmin', 'Tipo mínimo póliza sobre el dispuesto',
  '0.05+(0.11*(300000+0.5*200000)*0.11/(1-0.25)-((0.05-0.03)*300000+0.005*500000/5+0.0015*200000-0.004*500000-0.01*0.45*(300000+0.5*200000)))/300000')
# Aval: 200.000; CCF 50 %; comisión de riesgo 1 %; formalización 0,50 % en 5 años.
f('rar_a_raroc', 'RAROC aval: EAD = 50%·200.000; sin intereses',
  '(0.01*200000+0.005*200000/5-0.004*200000-0.01*0.45*0.5*200000)*(1-0.25)/(0.5*200000*1*0.11)')
f('rar_a_cmin', 'Comisión de riesgo mínima del aval',
  '0.01+(0.11*0.5*200000*0.11/(1-0.25)-(0.01*200000+0.005*200000/5-0.004*200000-0.01*0.45*0.5*200000))/200000')

# --- Fase 8: renta fija y renta variable ---
f('rf_prima_es', 'Prima de riesgo: 4,066 % - 3,416 % en pb', '(4.066-3.416)*100')
f('rf_pendiente', 'Pendiente 10a-2a: 3,3121 % - 3,0168 % en pb', '(3.3121-3.0168)*100')
f('bono_precio_anual', 'Bono cupón 3 % anual, 10 años, TIR 3,5 %: precio (VA de cupones y principal)', '-PV(0.035;10;3;100)')
f('bono_precio_100pb', 'Idem con TIR 4,5 %', '-PV(0.045;10;3;100)')
f('bono_precio_sem', 'Bono cupón 4 % semestral, 5 años, TIR 4,6 % (semestral): precio', '-PV(0.046/2;10;2;100)')
f('bono_tir_9584', 'TIR de un bono cupón 3 % anual, 10 años, precio 95,84', 'RATE(10;3;-95.84;100)')
f('bono_tir_sem', 'TIR semestral anualizada (x2) de cupón 4 %, 5 años, precio 102', '2*RATE(10;2;-102;100)')
f('ind_acum', 'Índice de 10.000 a 11.500 puntos: rentabilidad acumulada', '11500/10000-1')
f('ind_anual', 'Idem en 730 días: anualizada base 365', '(11500/10000)^(365/730)-1')
f('ind_total', 'Idem con dividendo 3 % anual: total acumulada aproximada', '(11500/10000)*(1.03)^(730/365)-1')

# --- Tipos de interés (D-044) ---
f('sm_dias', 'Cuenta 01/01/2026-31/03/2026: días del periodo (ambos incluidos)', '(DATE(2026;3;31)-DATE(2026;1;1)+1)')
f('sm_num_acr', 'Cuenta: números acreedores (5.000 hasta 14/01; 8.000 desde 15/01; 3.000 desde 01/03)', '((DATE(2026;1;15)-DATE(2026;1;1))*5000+(DATE(2026;2;10)-DATE(2026;1;15))*8000+(DATE(2026;3;31)-DATE(2026;3;1)+1)*3000)')
f('sm_num_deu', 'Cuenta: números deudores (-1.000 del 10/02 al 28/02)', '((DATE(2026;3;1)-DATE(2026;2;10))*1000)')
f('sm_medio', 'Cuenta: saldo medio = (números acreedores - deudores) / días', '(((DATE(2026;1;15)-DATE(2026;1;1))*5000+(DATE(2026;2;10)-DATE(2026;1;15))*8000+(DATE(2026;3;31)-DATE(2026;3;1)+1)*3000)-((DATE(2026;3;1)-DATE(2026;2;10))*1000))/(DATE(2026;3;31)-DATE(2026;1;1)+1)')
f('sm_int_acr', 'Cuenta: intereses acreedores al 1 % Act/365', '((DATE(2026;1;15)-DATE(2026;1;1))*5000+(DATE(2026;2;10)-DATE(2026;1;15))*8000+(DATE(2026;3;31)-DATE(2026;3;1)+1)*3000)*0.01/365')
f('sm_int_neto', 'Cuenta: intereses acreedores netos de retención del 19 %', '((DATE(2026;1;15)-DATE(2026;1;1))*5000+(DATE(2026;2;10)-DATE(2026;1;15))*8000+(DATE(2026;3;31)-DATE(2026;3;1)+1)*3000)*0.01/365*(1-0.19)')
f('sm_int_deu', 'Cuenta: intereses deudores al 7 % Act/365', '((DATE(2026;3;1)-DATE(2026;2;10))*1000)*0.07/365')
f('sm_liq_brutos', 'Cuenta: intereses acreedores redondeados al céntimo', 'ROUND(((DATE(2026;1;15)-DATE(2026;1;1))*5000+(DATE(2026;2;10)-DATE(2026;1;15))*8000+(DATE(2026;3;31)-DATE(2026;3;1)+1)*3000)*0.01/365;2)')
f('sm_liq_ret', 'Cuenta: retención = REDONDEAR(brutos redondeados x 19 %; 2)', 'ROUND(ROUND(((DATE(2026;1;15)-DATE(2026;1;1))*5000+(DATE(2026;2;10)-DATE(2026;1;15))*8000+(DATE(2026;3;31)-DATE(2026;3;1)+1)*3000)*0.01/365;2)*0.19;2)')
f('sm_liq_deu', 'Cuenta: intereses deudores redondeados al céntimo', 'ROUND(((DATE(2026;3;1)-DATE(2026;2;10))*1000)*0.07/365;2)')
f('sm_liq_neta', 'Cuenta: liquidación neta = brutos - retención - deudores (redondeados)', 'ROUND(((DATE(2026;1;15)-DATE(2026;1;1))*5000+(DATE(2026;2;10)-DATE(2026;1;15))*8000+(DATE(2026;3;31)-DATE(2026;3;1)+1)*3000)*0.01/365;2)-ROUND(ROUND(((DATE(2026;1;15)-DATE(2026;1;1))*5000+(DATE(2026;2;10)-DATE(2026;1;15))*8000+(DATE(2026;3;31)-DATE(2026;3;1)+1)*3000)*0.01/365;2)*0.19;2)-ROUND(((DATE(2026;3;1)-DATE(2026;2;10))*1000)*0.07/365;2)')

# --- Coberturas por tramo (D-052) ---
f('cob_z99', 'Cuantil normal al 99 %', 'NORMINV(0.99;0;1)')
f('cob_t1_cob', 'T1 EUR 500.000; inmueble 600.000 con recorte 30 %: cobertura', '600000*(1-0.3)/500000')
f('cob_t1_adic', 'T1: garantía bruta adicional para el 100 %', '(500000-600000*(1-0.3))/(1-0.3)')
f('cob_t2_f', 'T2 USD: factor adverso exp(z99 x 8 % x raíz(1))', 'EXP(NORMINV(0.99;0;1)*0.08*SQRT(1))')
f('cob_t2_e', 'T2 USD 300.000 a 1,085: exposición estresada en EUR', '(300000/1.085)*EXP(NORMINV(0.99;0;1)*0.08*SQRT(1))')
f('cob_t2_colchon', 'T2: colchón por tipo de cambio', '(300000/1.085)*EXP(NORMINV(0.99;0;1)*0.08*SQRT(1))-(300000/1.085)')
f('cob_t2_cob', 'T2: cobertura con 100.000 EUR en efectivo (recorte 0 %)', '100000/((300000/1.085)*EXP(NORMINV(0.99;0;1)*0.08*SQRT(1)))')
f('cob_t4_e', 'T4 GBP 150.000 a 0,85; 8 % vol 6,5 %, 6 meses: exposición estresada', '(150000/0.85)*EXP(NORMINV(0.99;0;1)*0.065*SQRT(0.5))')
f('cob_t4_cob', 'T4: acciones en GBP 50.000 con recorte 15 % (misma divisa): cobertura', '(50000/0.85*(1-0.15)*EXP(NORMINV(0.99;0;1)*0.065*SQRT(0.5)))/((150000/0.85)*EXP(NORMINV(0.99;0;1)*0.065*SQRT(0.5)))')
f('cob_t4_adic', 'T4: acciones adicionales (valor bruto en EUR) para el 100 %', '((150000/0.85)*EXP(NORMINV(0.99;0;1)*0.065*SQRT(0.5))-50000/0.85*(1-0.15)*EXP(NORMINV(0.99;0;1)*0.065*SQRT(0.5)))/((1-0.15)*EXP(NORMINV(0.99;0;1)*0.065*SQRT(0.5)))')
f('cob_t5_adm', 'T5 EUR 100.000; deuda pública USD 120.000 recorte 2 %, horizonte 1 año: garantía admisible', '120000/1.085*(1-0.02)/EXP(NORMINV(0.99;0;1)*0.08*SQRT(1))')
f('cob_t5_cob', 'T5: cobertura', '120000/1.085*(1-0.02)/EXP(NORMINV(0.99;0;1)*0.08*SQRT(1))/100000')
f('cap_simple', 'Capitalización simple 10.000 al 3 % durante 5 años', '10000*(1+0.03*5)')
f('cap_anual', 'Capitalización compuesta anual 10.000 al 3 % durante 5 años', 'FV(0.03;5;0;-10000)')
f('cap_mensual', 'Capitalización compuesta mensual 10.000 al 3 % durante 5 años', 'FV(0.03/12;60;0;-10000)')
f('cap_continua', 'Capitalización continua 10.000 al 3 % durante 5 años', '10000*EXP(0.03*5)')
f('dep_int', 'Depósito 20.000 al 2,5 % a 180 días Act/365: intereses brutos', '20000*0.025*180/365')
f('dep_neto', 'Idem: intereses netos de retención del 19 %', '20000*0.025*180/365*(1-0.19)')
f('dep_tae', 'Idem: TAE (pago al vencimiento) = (1 + 0,025 x 180/365)^(365/180) - 1', '(1+0.025*180/365)^(365/180)-1')
f('dep_mes_int', 'Depósito 20.000 al 2,5 % a 12 meses con liquidación mensual: intereses de cada mes', '20000*0.025/12')
f('eq_base', 'Tipo 3 % en Act/360 expresado en Act/365', '0.03*365/360')
f('eq_dto_int', 'Descuento 4 % a 90 días Act/360: tipo de interés equivalente', '0.04/(1-0.04*90/360)')
f('eq_int_dto', 'Interés 4 % a 90 días Act/360: tipo de descuento equivalente', '0.04/(1+0.04*90/360)')
f('fwd_3x6', 'Forward implícito 3x6: 3m 2,00 % (90 d) y 6m 2,20 % (180 d) Act/360', '((1+0.022*180/360)/(1+0.02*90/360)-1)/(90/360)')
f('fra_liq', 'FRA 1.000.000; K 2,40 %; L 2,60 %; 90 días Act/360: liquidación', '1000000*(0.026-0.024)*90/360/(1+0.026*90/360)')
f('real_exacto', 'Tipo real: nominal 3 %, inflación 2,2 %', '(1+0.03)/(1+0.022)-1')
f('dem_dias', 'Demora: días del 01/10/2026 al 15/12/2026', 'DATE(2026;12;15)-DATE(2026;10;1)')
f('dem_legal', 'Demora: 15.000 al 3,25 % durante esos días (base 365)', '15000*0.0325*(DATE(2026;12;15)-DATE(2026;10;1))/365')
f('dem_comercial', 'Demora comercial: 15.000 al 2,15 % + 8 pp durante esos días (base 365)', '15000*(0.0215+0.08)*(DATE(2026;12;15)-DATE(2026;10;1))/365')

# --- P-034 · Dibujos de un gráfico (análisis técnico, D-061); ejemplo inventado ---
f('tec_fib382', 'Fibonacci: movimiento de 7.200 a 7.276; nivel 38,2 % = 7.276 − 76 × 0,382', '7276-(7276-7200)*0.382')
f('tec_fib618', 'Fibonacci: movimiento de 7.200 a 7.276; nivel 61,8 %', '7276-(7276-7200)*0.618')
f('tec_fib618_baja', 'Fibonacci de una bajada: de 7.276 a 7.200; nivel 61,8 %', '7200-(7200-7276)*0.618')
f('tec_recta', 'Recta por (02/01/2026; 100) y (01/04/2026; 112): valor el 15/06/2026', '100+(112-100)*(DATE(2026;6;15)-DATE(2026;1;2))/(DATE(2026;4;1)-DATE(2026;1;2))')
f('tec_pendiente', 'Pendiente de esa recta por día', '(112-100)/(DATE(2026;4;1)-DATE(2026;1;2))')
f('tec_canal', 'Canal: paralela por (02/03/2026; 95): desplazamiento frente a la recta', '95-(100+(112-100)*(DATE(2026;3;2)-DATE(2026;1;2))/(DATE(2026;4;1)-DATE(2026;1;2)))')
f('tec_medir_pct', 'Medir de 7.208 a 7.264: cambio en %', '(7264-7208)/7208')
f('tec_medir_dias', 'Medir del 10/11/2026 al 04/12/2026: días naturales', 'DATE(2026;12;4)-DATE(2026;11;10)')

# --- Resumen de fórmulas de asesoramiento (D-073), con funciones nativas de Calc ---
f('rf_tae', 'TAE con i12 = 0,5 %', 'EFFECT(0.06;12)')
f('rf_ik', 'Tipo mensual equivalente a TAE 6 %', '(1+0.06)^(1/12)-1')
f('rf_re', 'Rentabilidad efectiva 1.000 → 1.500 en 5 años', 'RRI(5;1000;1500)')
f('rf_tgr', 'TGR de 10 %, −5 % y 8 %', 'GEOMEAN(1.1;0.95;1.08)-1')
f('rf_fisher', 'Fisher: real con nominal 5 % e inflación 2 %', '(1.05/1.02)-1')
f('rf_varp', 'Varianza poblacional de 2, 4 y 6', 'VARP(2;4;6)')
f('rf_desvp', 'Desviación típica poblacional de 2, 4 y 6', 'STDEVP(2;4;6)')
f('rf_vars', 'Varianza muestral de 2, 4 y 6', 'VAR(2;4;6)')
f('rf_esperanza', 'Esperanza: 10 (60 %) y −5 (40 %)', 'SUMPRODUCT({10;-5};{0.6;0.4})')
f('rf_normal3', 'Probabilidad exacta de μ ± 3σ', 'NORMDIST(3;0;1;1)-NORMDIST(-3;0;1;1)')
f('rf_fixing', 'Fixing de 1,0950 y 1,0850', 'AVERAGE(1.095;1.085)')
f('rf_difc', 'Diferencial comprador (1,0950 − 1,09) / 1,09', '(1.095-1.09)/1.09')
f('rf_forward', 'Forward 1,10 · (1 + 4 %·90/360) / (1 + 3 %·90/360)', '1.1*(1+0.04*90/360)/(1+0.03*90/360)')
f('rf_bono', 'Bono 100, cupón 5 %, 3 años, TIR 4 %', 'PV(0.04;3;-5;-100)')
f('rf_bono_curva', 'Bono cupón 5 % con curva 3 %, 4 %, 5 %', '5/1.03+5/1.04^2+105/1.05^3')
f('rf_letra', 'Letra 1.000 al 3 % a 180 días (base 365)', '1000/(1+0.03*180/365)')
f('rf_letra_i', 'Rentabilidad de 985,42 a 1.000 en 180 días (base 365)', '(1000-985.42)/985.42*365/180')
f('rf_anualizada', 'Anualizar 5 % en 180 días', '1.05^(365/180)-1')
f('rf_cartera', 'σ cartera 60/40, σ 20 % y 10 %, ρ 0,3', 'SQRT(0.6^2*0.2^2+0.4^2*0.1^2+2*0.6*0.4*0.3*0.2*0.1)')
f('rf_ir', 'Ratio de información (9 % − 1,2·7 %) / 4 %', '(0.09-1.2*0.07)/0.04')

# --- 6. Rentabilidades: bloque de datos en celdas ---
precios = [100, 102, 101, 105, 104, 108]

def cell(v=None, formula=None, text=None):
    if formula: return f'<table:table-cell table:formula="of:={html.escape(formula)}"/>'
    if text is not None: return f'<table:table-cell office:value-type="string"><text:p>{html.escape(text)}</text:p></table:table-cell>'
    return f'<table:table-cell office:value-type="float" office:value="{v}"/>'

rows = []
rows.append(cell(text='id') + cell(text='descripcion') + cell(text='valor'))
for i, d, fo in filas:
    rows.append(cell(text=i) + cell(text=d) + cell(formula=fo))
# fila de precios en D..I de la fila siguiente a las fórmulas
n0 = len(rows) + 1  # número de fila (1-based) de los precios
rows.append(cell(text='precios') + cell(text='Serie inventada (6 precios)') + cell(text='') + ''.join(cell(v=p) for p in precios))
cols = 'DEFGHI'
simples = ';'.join(f'[.{cols[k+1]}{n0}]/[.{cols[k]}{n0}]-1' for k in range(5))
# rentabilidades en filas auxiliares
rows.append(cell(text='r_simples') + cell(text='Rentabilidades simples') + cell(text='') + cell(text='') + ''.join(cell(formula=f'[.{cols[k+1]}{n0}]/[.{cols[k]}{n0}]-1') for k in range(5)))
rows.append(cell(text='r_log') + cell(text='Rentabilidades logarítmicas') + cell(text='') + cell(text='') + ''.join(cell(formula=f'LN([.{cols[k+1]}{n0}]/[.{cols[k]}{n0}])') for k in range(5)))
rs, rl = n0 + 1, n0 + 2
R_S, R_L = f'[.E{rs}:.I{rs}]', f'[.E{rl}:.I{rl}]'
for i, d, fo in [
    ('rent_total', 'Rentabilidad total (108/100-1)', f'[.I{n0}]/[.D{n0}]-1'),
    ('media_s', 'Media de rentabilidades simples', f'AVERAGE({R_S})'),
    ('media_l', 'Media de rentabilidades log', f'AVERAGE({R_L})'),
    ('var_s', 'Varianza muestral simples (VAR.S)', f'VAR({R_S})'),
    ('var_l', 'Varianza muestral log (VAR.S)', f'VAR({R_L})'),
    ('sd_s', 'Desviación típica muestral simples', f'STDEV({R_S})'),
    ('sd_l', 'Desviación típica muestral log', f'STDEV({R_L})'),
    ('vol_s_252', 'Volatilidad anualizada simples (x raíz 252)', f'STDEV({R_S})*SQRT(252)'),
    ('vol_l_252', 'Volatilidad anualizada log (x raíz 252)', f'STDEV({R_L})*SQRT(252)'),
    ('vol_l_12', 'Volatilidad anualizada log (x raíz 12)', f'STDEV({R_L})*SQRT(12)'),
]:
    rows.append(cell(text=i) + cell(text=d) + cell(formula=fo))

# --- 7. Estructurador de financiación (D-056): calendario en celdas con sus fórmulas ---
# Caso inventado: A 20 M€ lineal, B 15 M€ bullet (+0,50 %), 7 años, Euríbor 2,10 %, rejilla
# DFN/EBITDA con un año de retraso, comisión 1 %, impuesto 25 %, banco: fondos E+0,30 %,
# PD 1 %, LGD 45 %, opex 0,30 %, capital 10 %. Columna D = año 0; E…K = años 1…7.
EBITDA_EST = [10, 10, 10.5, 11, 11.5, 12, 12.5, 13]  # año 0 y años 1…7
COLS_EST = 'DEFGHIJK'

def bloque_estructura(pre, plazo_a, f_ebitda=1, d_eur=0):
    eur = 0.021 + d_eur
    base = len(rows) + 1
    nombres = ['ebitda', 'deuda_a', 'deuda_b', 'ratio', 'margen', 'intereses', 'princ_a', 'princ_b',
               'servicio', 'impuestos', 'cfads', 'dscr', 'icr', 'raroc', 'flujo']
    r = {k: base + i for i, k in enumerate(nombres)}
    c = lambda col, k: f'[.{col}{r[k]}]'
    def fila(k, desc, celdas):
        rows.append(cell(text=f'{pre}_fila_{k}') + cell(text=desc) + cell(text='') + ''.join(celdas))
    fila('ebitda', 'EBITDA (año 0 y años 1…7)' if f_ebitda == 1 else f'EBITDA (año 0 y años 1…7 × {f_ebitda})', [cell(v=v if k == 0 else v * f_ebitda) for k, v in enumerate(EBITDA_EST)])
    fila('deuda_a', 'Deuda viva A al inicio del año', [cell(text='')] + [cell(v=20) if k == 1 else cell(formula=f"{c(COLS_EST[k-1], 'deuda_a')}-{c(COLS_EST[k-1], 'princ_a')}") for k in range(1, 8)])
    fila('deuda_b', 'Deuda viva B al inicio del año', [cell(text='')] + [cell(v=15) if k == 1 else cell(formula=f"{c(COLS_EST[k-1], 'deuda_b')}-{c(COLS_EST[k-1], 'princ_b')}") for k in range(1, 8)])
    fila('ratio', 'DFN/EBITDA para el margen: (deuda al inicio − caja 2) / EBITDA del año anterior', [cell(text='')] + [cell(formula=f"({c(COLS_EST[k], 'deuda_a')}+{c(COLS_EST[k], 'deuda_b')}-2)/{c(COLS_EST[k-1], 'ebitda')}") for k in range(1, 8)])
    fila('margen', 'Margen de la rejilla (>3 → 2,75 %; 2,5–3 → 2,50 %; 2–2,5 → 2,25 %; ≤2 → 2,00 %)', [cell(text='')] + [cell(formula=f"IF({c(COLS_EST[k], 'ratio')}>3;0.0275;IF({c(COLS_EST[k], 'ratio')}>2.5;0.025;IF({c(COLS_EST[k], 'ratio')}>2;0.0225;0.02)))") for k in range(1, 8)])
    fila('intereses', 'Intereses: A × (Euríbor + margen) + B × (Euríbor + margen + 0,50 %)', [cell(text='')] + [cell(formula=f"{c(COLS_EST[k], 'deuda_a')}*({eur}+{c(COLS_EST[k], 'margen')})+{c(COLS_EST[k], 'deuda_b')}*({eur}+{c(COLS_EST[k], 'margen')}+0.005)") for k in range(1, 8)])
    fila('princ_a', f'Principal A lineal (20 / {plazo_a})', [cell(text='')] + [cell(formula=f"MIN({c(COLS_EST[k], 'deuda_a')};20/{plazo_a})") for k in range(1, 8)])
    fila('princ_b', 'Principal B (bullet en el año 7)', [cell(text='')] + [cell(formula=c(COLS_EST[k], 'deuda_b')) if k == 7 else cell(v=0) for k in range(1, 8)])
    fila('servicio', 'Servicio de deuda', [cell(text='')] + [cell(formula=f"{c(COLS_EST[k], 'intereses')}+{c(COLS_EST[k], 'princ_a')}+{c(COLS_EST[k], 'princ_b')}") for k in range(1, 8)])
    fila('impuestos', 'Impuestos: 25 % × (EBITDA − D&A 1,5 − intereses)', [cell(text='')] + [cell(formula=f"0.25*({c(COLS_EST[k], 'ebitda')}-1.5-{c(COLS_EST[k], 'intereses')})") for k in range(1, 8)])
    fila('cfads', 'CFADS: EBITDA − capex 2 − ΔNOF 0,5 − impuestos', [cell(text='')] + [cell(formula=f"{c(COLS_EST[k], 'ebitda')}-2-0.5-{c(COLS_EST[k], 'impuestos')}") for k in range(1, 8)])
    fila('dscr', 'DSCR: CFADS / (intereses + principal A) (sin el bullet)', [cell(text='')] + [cell(formula=f"{c(COLS_EST[k], 'cfads')}/({c(COLS_EST[k], 'intereses')}+{c(COLS_EST[k], 'princ_a')})") for k in range(1, 8)])
    fila('icr', 'ICR: EBITDA / intereses', [cell(text='')] + [cell(formula=f"{c(COLS_EST[k], 'ebitda')}/{c(COLS_EST[k], 'intereses')}") for k in range(1, 8)])
    deuda = lambda col: f"({c(col, 'deuda_a')}+{c(col, 'deuda_b')})"
    fila('raroc', 'RAROC: (intereses + 0,35/7 − (E+0,30 %)·D − 1 %·45 %·D − 0,30 %·D) × 75 % / (10 %·D)', [cell(text='')] + [cell(formula=f"({c(COLS_EST[k], 'intereses')}+0.35/7-({eur}+0.003)*{deuda(COLS_EST[k])}-0.01*0.45*{deuda(COLS_EST[k])}-0.003*{deuda(COLS_EST[k])})*(1-0.25)/(0.1*{deuda(COLS_EST[k])})") for k in range(1, 8)])
    fila('flujo', 'Flujos del banco: −entregado en el año 0; servicio de deuda en los años 1…7', [cell(formula='-35*(1-0.01)')] + [cell(formula=c(COLS_EST[k], 'servicio')) for k in range(1, 8)])
    return r, c

r, c = bloque_estructura('estr', 7)
for i, d, fo in [
    ('estr_entregado', 'Estructura: entregado = 35 × (1 − 1 %)', '35*(1-0.01)'),
    ('estr_intereses', 'Estructura: intereses totales', f"SUM([.E{r['intereses']}:.K{r['intereses']}])"),
    ('estr_devuelto', 'Estructura: total devuelto (servicio de deuda)', f"SUM([.E{r['servicio']}:.K{r['servicio']}])"),
    ('estr_dscr1', 'Estructura: DSCR año 1', c('E', 'dscr')),
    ('estr_icr1', 'Estructura: ICR año 1', c('E', 'icr')),
    ('estr_m1', 'Estructura: margen año 1', c('E', 'margen')),
    ('estr_m3', 'Estructura: margen año 3', c('G', 'margen')),
    ('estr_m5', 'Estructura: margen año 5', c('I', 'margen')),
    ('estr_tir', 'Estructura: TIR del banco (IRR)', f"IRR([.D{r['flujo']}:.K{r['flujo']}])"),
    ('estr_raroc1', 'Estructura: RAROC año 1', c('E', 'raroc')),
    ('estr_dscr7', 'Estructura: DSCR año 7 (sin el bullet)', c('K', 'dscr')),
]:
    rows.append(cell(text=i) + cell(text=d) + cell(formula=fo))
r6, c6 = bloque_estructura('estr6', 6)
rows.append(cell(text='estr6_dscr1') + cell(text='Estructura con el tramo A a 6 años: DSCR año 1') + cell(formula=c6('E', 'dscr')))
rows.append(cell(text='estr6_intereses') + cell(text='Estructura con el tramo A a 6 años: intereses totales') + cell(formula=f"SUM([.E{r6['intereses']}:.K{r6['intereses']}])"))

# Sensibilidad (D-057): EBITDA de los años 1…7 −10 % y Euríbor +1 p.p.
rS, cS = bloque_estructura('estrS', 7, 0.9, 0.01)
for i, d, fo in [
    ('estrS_dscrmin', 'Sensibilidad EBITDA −10 % y Euríbor +1 p.p.: DSCR mínimo', f"MIN([.E{rS['dscr']}:.K{rS['dscr']}])"),
    ('estrS_tir', 'Sensibilidad EBITDA −10 % y Euríbor +1 p.p.: TIR del banco', f"IRR([.D{rS['flujo']}:.K{rS['flujo']}])"),
    ('estrS_raroc1', 'Sensibilidad EBITDA −10 % y Euríbor +1 p.p.: RAROC año 1', cS('E', 'raroc')),
]:
    rows.append(cell(text=i) + cell(text=d) + cell(formula=fo))
# Punto de ruptura despejado del DSCR del año 1 = 1,20 (el año 1 es el más ajustado):
# CFADS1 = E1 − 2,5 − 0,25·(E1 − 1,5 − I1) = 1,20·(I1 + 20/7)
rows.append(cell(text='ruptura_ebitda') + cell(text='Ruptura: caída del EBITDA del año 1 con la que el DSCR del año 1 es 1,20x') + cell(formula=f"1-((1.2*({c('E', 'intereses')}+20/7)+2.125-0.25*{c('E', 'intereses')})/0.75)/10"))
# Con E1 = 10: CFADS1 = 5,375 + 0,25·I1 = 1,20·(I1 + 20/7) → I1 = (5,375 − 1,2·20/7)/0,95; I1 = 35·e + 20·m + 15·(m + 0,5 %)
rows.append(cell(text='ruptura_euribor') + cell(text='Ruptura: subida del Euríbor con la que el DSCR del año 1 es 1,20x') + cell(formula=f"((5.375-1.2*20/7)/0.95-20*{c('E', 'margen')}-15*({c('E', 'margen')}+0.005))/35-0.021"))
# Capex: CFADS1 = 10 − capex − 0,5 − impuestos1 = 1,20·(I1 + 20/7)
rows.append(cell(text='ruptura_capex') + cell(text='Ruptura: subida del capex con la que el DSCR del año 1 es 1,20x') + cell(formula=f"(10-0.5-{c('E', 'impuestos')}-1.2*({c('E', 'intereses')}+20/7))/2-1"))

body = ''.join(f'<table:table-row>{r}</table:table-row>' for r in rows)
doc = f'''<?xml version="1.0" encoding="UTF-8"?>
<office:document xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:of="urn:oasis:names:tc:opendocument:xmlns:of:1.2" office:version="1.2" office:mimetype="application/vnd.oasis.opendocument.spreadsheet">
<office:body><office:spreadsheet><table:table table:name="referencias">{body}</table:table></office:spreadsheet></office:body></office:document>
'''
open(sys.argv[1], 'w').write(doc)
