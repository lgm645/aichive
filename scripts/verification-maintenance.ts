import {maintainVerification} from '../src/auth/verification-maintenance';
import {verificationMaintenanceAdapter} from '../src/platform/auth/verification-maintenance';

// Operator-provisioned AICHIVE environment only. Never load notice credentials.
maintainVerification(verificationMaintenanceAdapter(process.env)).then(result=>{
  console.log(JSON.stringify({check:'verification maintenance',...result}));
  if(result.retry>0) process.exitCode=1;
}).catch(()=>{console.error('FAIL verification maintenance; configuration/provider details suppressed');process.exitCode=1;});
