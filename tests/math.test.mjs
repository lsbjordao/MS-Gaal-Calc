import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../src/math.js';
const close=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<t,`${a} ≠ ${b}`);
const nearArray=(a,b,t=1e-8)=>{assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)Array.isArray(a[i])?nearArray(a[i],b[i],t):close(a[i],b[i],t);};
test('parser de expressões escalares e precedência',()=>{close(M.scalar('2+3*4'),14);close(M.scalar('(2+3)*4'),20);close(M.scalar('sqrt(25)+pi^0'),6);close(M.scalar('2^3^2'),512);close(M.scalar('-2^2'),-4);});
test('parser de vetores e matrizes',()=>{assert.deepEqual(M.parseVector('[1,2,3]'),[1,2,3]);assert.deepEqual(M.parseMatrix('[1,2;3,4]'),[[1,2],[3,4]]);assert.deepEqual(M.parseMatrix('[[1,2],[3,4]]'),[[1,2],[3,4]]);});
test('norma, projeção, ângulo, produto escalar e vetorial',()=>{close(M.norm([3,4]),5);close(M.dot([1,2,3],[4,5,6]),32);nearArray(M.cross([1,0,0],[0,1,0]),[0,0,1]);nearArray(M.proj([3,4],[1,0]),[3,0]);close(M.angle([1,0],[0,1]),Math.PI/2);});
test('determinante, inversa, transposta e multiplicação',()=>{const A=[[2,1],[1,3]];close(M.det(A),5);nearArray(M.inv(A),[[.6,-.2],[-.2,.4]]);nearArray(M.matmul(A,M.inv(A)),[[1,0],[0,1]]);nearArray(M.transpose(A),A);});
test('posto e escalonamento',()=>{assert.equal(M.rank([[1,2],[2,4]]),1);nearArray(M.rref([[1,2],[2,4]]),[[1,2],[0,0]]);});
test('sistema com solução única',()=>{const r=M.solve([[2,1],[1,3]],[5,7]);assert.equal(r.classification,'unique');nearArray(r.particular,[1.6,1.8]);});
test('sistemas indeterminado e impossível',()=>{assert.equal(M.solve([[1,1],[2,2]],[2,4]).classification,'infinite');assert.equal(M.solve([[1,1],[2,2]],[2,5]).classification,'inconsistent');});
test('geometria: distância, ponto médio, reta, plano e área',()=>{close(M.distance([0,0],[3,4]),5);nearArray(M.midpoint([2,4],[4,8]),[3,6]);const r=M.line2([0,0],[1,1]);close(r.a+r.b,0);const p=M.plane3([0,0,0],[1,0,0],[0,1,0]);nearArray(p.normal,[0,0,1]);close(M.triangleArea([0,0],[4,0],[0,3]),6);});
test('circunferência por três pontos',()=>{const c=M.circle3([1,0],[0,1],[-1,0]);nearArray(c.center,[0,0]);close(c.radius,1);});
test('decomposição LU',()=>{const A=[[4,3],[6,3]],{P,L,U}=M.lu(A);nearArray(M.matmul(P,A),M.matmul(L,U));});
test('decomposição QR',()=>{const A=[[1,1],[1,-1],[0,1]],{Q,R}=M.qr(A);nearArray(M.matmul(Q,R),A);});
test('decomposição SVD',()=>{const A=[[3,0],[0,2]],{U,S,Vt}=M.svd(A);nearArray(M.matmul(M.matmul(U,[[S[0],0],[0,S[1]]]),Vt),A,1e-6);});
test('pseudoinversa e mínimos quadrados',()=>{const A=[[1,0],[0,1],[1,1]],b=[1,2,3];const x=M.lstsq(A,b);nearArray(x.solution,[1,2]);nearArray(M.matmul(M.matmul(A,M.pinv(A)),A),A,1e-6);});
test('validações matemáticas',()=>{assert.throws(()=>M.inv([[1,2],[2,4]]),/singular/i);assert.throws(()=>M.cross([1,2,3,4],[1,2,3,4]),/dimensão|componentes/);assert.throws(()=>M.scalar('alert(1)'),/desconhecida/);});
test('forma exata: inteiros, frações e raízes',()=>{
 assert.equal(M.exactForm(3),'3');assert.equal(M.exactForm(0.25),'1/4');assert.equal(M.exactForm(12/11),'12/11');assert.equal(M.exactForm(-0.8),'-4/5');assert.equal(M.exactForm(5/3),'5/3');
 assert.equal(M.exactForm(Math.SQRT2/2),'√2/2');assert.equal(M.exactForm(Math.sqrt(6)),'√6');assert.equal(M.exactForm(5*Math.sqrt(3)/2),'5√3/2');assert.equal(M.exactForm(-2*Math.sqrt(2)),'-2√2');assert.equal(M.exactForm(-Math.sqrt(2)/3),'-√2/3');
 assert.equal(M.exactForm(Math.PI),null);assert.equal(M.exactForm(0.1234567891),null);});
test('forma exata de vetores e matrizes',()=>{assert.equal(M.exactText([0.25,1]),'[ 1/4, 1 ]');assert.equal(M.exactText([[0.5,-0.25],[-0.5,0.75]]),'[ 1/2    -1/4 ]\n[ -1/2    3/4 ]');assert.equal(M.exactText([1,2]),null);assert.equal(M.exactText([Math.PI,0.5]),null);assert.equal(M.exactText(0.5),'1/2');});
test('parser aceita √n e coeficiente antes de √',()=>{close(M.scalar('√2'),Math.SQRT2);close(M.scalar('5√3/2'),5*Math.sqrt(3)/2);close(M.scalar('√(9)+1'),4);});
test('produto misto e coplanaridade',()=>{close(M.tripleProduct([2,-2,0],[-8,0,2],[2,2,-1]),0);close(M.tripleProduct([1,0,0],[0,1,0],[0,0,1]),1);close(M.tripleProduct([1,2],[3,4],[5,6]),0);assert.throws(()=>M.tripleProduct([1,2,3,4],[1,2,3,4],[1,2,3,4]),/componentes/);});
test('classificação de matrizes',()=>{
 const has=(A,p)=>M.classifyMatrix(A).propriedades.includes(p);
 assert.ok(has([[0,-1,-4],[1,0,2],[4,-2,0]],'antissimétrica'));assert.ok(!has([[0,-1,-4],[1,0,2],[4,-2,0]],'simétrica'));
 assert.ok(has([[1,2,3],[2,2,2],[3,2,1]],'simétrica'));assert.ok(has([[2,1,2],[0,1,1],[0,0,1]],'triangular superior'));assert.ok(!has([[2,1,2],[0,1,1],[0,0,1]],'triangular inferior'));
 assert.ok(has([[0,-1],[1,0]],'ortogonal'));assert.ok(has([[1,2],[2,4]],'singular'));assert.ok(has([[3,1],[2,2]],'invertível'));assert.ok(has([[1,0],[0,-1]],'involutória'));
 assert.ok(has([[2,4,6]],'matriz linha'));assert.ok(has([[1],[2]],'matriz coluna'));assert.ok(has([[1,0],[0,1]],'identidade'));
 assert.equal(M.classifyMatrix([[1,2,3]]).dimensao,'1×3');close(M.classifyMatrix([[6,3],[2,-4]]).determinante,-30);});
test('sistemas: homogêneo e solução geral',()=>{
 const h=M.solve([[-3,2,-1],[4,-1,2],[1,-3,4]],[0,0,0]);assert.equal(h.homogeneous,true);assert.equal(h.classification,'unique');assert.equal(M.solve([[2,1],[1,3]],[5,7]).homogeneous,false);
 const r=M.solve([[1,1,1],[0,1,1]],[3,2]);assert.equal(r.classification,'infinite');assert.equal(M.generalSolution(r),'(x, y, z) = (1, 2, 0) + t·(0, -1, 1)');
 assert.equal(M.generalSolution(M.solve([[3,4],[-2,1]],[8,-1])),'(x, y) = (12/11, 13/11)');assert.equal(M.generalSolution(M.solve([[1,1],[2,2]],[2,5])),'Sem solução');});
