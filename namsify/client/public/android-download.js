(async()=>{
 const status=document.getElementById('apk-status'), download=document.getElementById('apk-download'), checksum=document.getElementById('apk-checksum');
 try{
  const response=await fetch('https://api.github.com/repos/namanartist/Namsify/releases?per_page=30',{headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(8000)});
  if(!response.ok)throw Error('Release lookup unavailable');
  const releases=await response.json();
  if(!Array.isArray(releases))throw Error('Unexpected release response');
  const ordered=[...releases.filter(r=>!r.prerelease),...releases.filter(r=>r.prerelease)];
  for(const release of ordered){
   const preview=release.prerelease&&/^android-preview-[a-f0-9]{12}$/.test(release.tag_name);
   const stable=!release.prerelease&&/^android-v\d+\.\d+\.\d+$/.test(release.tag_name);
   if(release.draft||(!preview&&!stable))continue;
   const filename=preview?'Namsify-Preview.apk':'Namsify.apk';
   const prefix='https://github.com/namanartist/Namsify/releases/download/'+release.tag_name+'/';
   const apk=release.assets?.find(a=>a.name===filename&&a.state==='uploaded'&&a.browser_download_url===prefix+filename);
   const sha=release.assets?.find(a=>a.name===filename+'.sha256'&&a.state==='uploaded'&&a.browser_download_url===prefix+filename+'.sha256');
   if(!apk||!sha)continue;
   download.href=apk.browser_download_url;download.textContent=preview?'Download preview APK':'Download APK';download.hidden=false;checksum.href=sha.browser_download_url;checksum.hidden=false;
   status.textContent=(preview?'Testing preview (debug signed; not a production release)':release.tag_name.replace('android-v','Version '))+' · '+Math.max(1,Math.round(apk.size/1024))+' KB';return;
  }
  status.textContent='The signed APK has not been published yet. Use the web player in the meantime.';
 }catch{status.textContent='Could not check APK availability. Visit the official releases page or use the web player.'}
})();
