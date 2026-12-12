<?php
// Neuilly: the CRM receipt is authoritative. Email is an additional internal alert.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function finishRequest($code, $data = ['success'=>false]) {
    http_response_code($code);
    echo json_encode($data);
    exit;
}
if (!function_exists('curl_init') || !function_exists('mail')) finishRequest(503);
if ($_SERVER['REQUEST_METHOD'] === 'GET') finishRequest(200, ['ready'=>true]);
if ($_SERVER['REQUEST_METHOD'] !== 'POST') finishRequest(405);
$origin = (isset($_SERVER['HTTP_ORIGIN'])?$_SERVER['HTTP_ORIGIN']:'');
if (!in_array($origin, ['https://www.mistralpro-reno.fr','https://mistralpro-reno.fr'], true)) finishRequest(403);
if (strtolower(trim(explode(';', (isset($_SERVER['CONTENT_TYPE'])?$_SERVER['CONTENT_TYPE']:''))[0])) !== 'application/json') finishRequest(415);
$raw = file_get_contents('php://input', false, null, 0, 8193);
if (strlen($raw)>8192) finishRequest(413);
$p = json_decode($raw,true);
if (!is_array($p) || !empty($p['website'])) finishRequest(400);
foreach (['submission_id','telephone','bien','surface','code_postal'] as $k) {
    if (!isset($p[$k]) || !is_string($p[$k])) finishRequest(400);
}
$id=$p['submission_id'];
$phone=preg_replace('/[ .()-]/','',$p['telephone']);
$phone=preg_replace('/^0033/','+33',$phone);
if (!preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/D',$id)
    || !preg_match('/^(?:0|[+]33)[1-9][0-9]{8}$/D',$phone)
    || !preg_match('/^(?:75|77|78|91|92|93|94|95)[0-9]{3}$/D',$p['code_postal'])
    || !preg_match('/^[1-9][0-9]{0,3}$/D',$p['surface'])
    || !in_array($p['bien'], ['Appartement','Maison','Autre bien'],true)) finishRequest(400);
// Existing requests without an origin page keep their payload hash.
$pages=['neuilly-sur-seine'=>'Neuilly-sur-Seine','neuilly-sur-marne'=>'Neuilly-sur-Marne','paris-17'=>'Paris 17e',
    'paris-8'=>'Paris 8e','levallois-perret'=>'Levallois-Perret','boulogne-billancourt'=>'Boulogne-Billancourt',
    'hauts-de-seine'=>'Hauts-de-Seine','seine-saint-denis'=>'Seine-Saint-Denis',
    'val-de-marne'=>'Val-de-Marne','seine-et-marne'=>'Seine-et-Marne',
    'yvelines'=>'Yvelines','essonne'=>'Essonne','val-d-oise'=>'Val-d’Oise'];
$key=isset($p['page'])?$p['page']:'neuilly-sur-seine';
if (!is_string($key) || !isset($pages[$key])) finishRequest(400);
$city=$pages[$key];
$label=($key==='neuilly-sur-seine')?'Neuilly':$city;
$detail='Demande de rappel sous 48 h - page '.$city.' - '.$p['bien'].' - '.$p['surface'].' m2';
$lead=['submission_id'=>$id,'nom'=>'Rappel site '.$label,'telephone'=>$phone,
       'code_postal'=>$p['code_postal'],'travaux'=>['Rénovation'],'message'=>$detail];
foreach (['utm_source','utm_medium','utm_campaign','utm_content','utm_term','campaign_id','ad_group_id','ad_id'] as $key) {
    if (isset($p[$key]) && is_string($p[$key]) && strlen($p[$key])<=150 && !preg_match('/[[:cntrl:]]/',$p[$key])) $lead[$key]=$p[$key];
}
$ch=curl_init('https://facebook-ads-backend-s20a.onrender.com/public/lead-requests');
curl_setopt_array($ch,[CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>json_encode($lead),CURLOPT_RETURNTRANSFER=>true,
    CURLOPT_CONNECTTIMEOUT=>8,CURLOPT_TIMEOUT=>24,CURLOPT_HTTPHEADER=>['Content-Type: application/json','Origin: '.$origin]]);
$result=json_decode((string)curl_exec($ch),true);
$status=curl_getinfo($ch,CURLINFO_HTTP_CODE);
if (in_array($status,[400,403,413,415,429],true)) finishRequest($status);
if ($status<200 || $status>=300 || ((isset($result['success'])?$result['success']:false))!==true || ((isset($result['stored'])?$result['stored']:false))!==true || ((isset($result['receipt'])?$result['receipt']:null))!==$id) finishRequest(502);
if (((isset($result['duplicate'])?$result['duplicate']:true))===false) {
    $text=$detail."\r\nCode postal : ".$p['code_postal']."\r\nTelephone : ".$phone."\r\nReference : ".$id;
    if (!@mail('contact@mistralpro-reno.fr','Demande de rappel - site '.$city,$text,"From: Mistral Pro Reno <contact@mistralpro-reno.fr>\r\nContent-Type: text/plain; charset=UTF-8")) error_log('MPR Neuilly: mail indisponible, demande enregistree dans le CRM');
}
finishRequest(200,['success'=>true,'stored'=>true,'receipt'=>$id]);
