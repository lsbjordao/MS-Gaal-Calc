/**
 * Exemplos de uso de cada operação, carregados pelo botão "Exemplo ↺".
 * São dados didáticos próprios.
 * Campos não listados recebem o valor padrão do formulário.
 */
export const OPERATION_EXAMPLES={
 vectors:{
  vadd:{a:'1, 2, 3',b:'4, -1, 2'},
  vsub:{a:'5, 3',b:'2, 7'},
  dot:{a:'2, -1, 3',b:'1, 4, 2'},
  classify:{a:'2, 1',b:'-1, 2'},
  cross:{a:'1, 0, 2',b:'0, 3, -1'},
  norm:{a:'2, 3, 6'},
  angle:{a:'1, 0',b:'1, 1'},
  proj:{a:'3, 1',b:'2, 0'},
  unit:{a:'0, 3, 4'},
  distance:{a:'1, 2, 2',b:'4, 6, 2'},
  triple:{a:'1, 0, 0',b:'0, 2, 0',c:'1, 1, 3'}
 },
 matrices:{
  det:{a:'1, 2, 0; 3, -1, 4; 2, 0, 1'},
  expression:{a:'1, 2; 0, 3',b:'2, 0; 1, 1',c:'',expression:'A*B - 2*transpose(A)'},
  inv:{a:'4, 7; 2, 6'},
  rank:{a:'1, 2, 3; 2, 4, 6; 1, 0, 1'},
  classify:{a:'2, 0, 0; 0, 5, 0; 0, 0, -1'},
  rref:{a:'1, 2, -1; 2, 3, 1; 3, 5, 0'},
  matmul:{a:'1, 2; 3, 4',b:'0, 1; 1, 0'},
  matadd:{a:'1, -2; 0, 3',b:'4, 1; -1, 2'},
  matsub:{a:'5, 3; 2, 1',b:'1, 1; 1, 1'},
  transpose:{a:'1, 2, 3; 4, 5, 6'},
  trace:{a:'3, 1, 0; 2, 4, 1; 0, 5, 2'},
  eigen:{a:'4, 1; 2, 3'},
  lu:{a:'2, 1, 1; 4, 3, 3; 8, 7, 9'},
  qr:{a:'1, 1; 1, -1; 0, 1'},
  svd:{a:'3, 0; 4, 5'},
  pinv:{a:'1, 0; 0, 1; 1, 1'},
  scale:{a:'1, -2; 3, 0',k:'3'},
  power:{a:'1, 1; 0, 1',k:'3'}
 },
 systems:{
  solve:{a:'2, 1; 1, -1',b:'5, 1'},
  equations:{equations:'x+y=5\n2x-y=4'},
  discuss:{paramEquations:'kx+y=1\nx+ky=1',parameter:'k'},
  cramer:{equations:'2x+y-z=1\nx-y+2z=5\n3x+2y+z=10'},
  rrefsys:{a:'1, 1, 1; 0, 2, 5; 2, 5, -1',b:'6, -4, 27'},
  lstsq:{a:'1, 0; 1, 1; 1, 2',b:'1, 2, 2'},
  rankcoef:{a:'1, 2, 3; 2, 4, 6; 0, 1, 1'}
 },
 geometry:{
  distance:{a:'0, 0',b:'3, 4'},
  midpoint:{a:'2, 4',b:'6, -2'},
  line:{a:'1, 1',b:'3, 5'},
  area:{a:'0, 0',b:'4, 0',c:'0, 3'},
  plane:{a:'1, 0, 0',b:'0, 1, 0',c:'0, 0, 1'},
  circle:{a:'1, 0',b:'0, 1',c:'-1, 0'}
 },
 transform:{
  apply:{a:'0, -1; 1, 0',b:'2, 1'},
  images:{u1:'1, 1',w1:'3, 2',u2:'1, -1',w2:'1, 0',b:'2, 5'},
  basis:{a:'2, 0; 0, 3'},
  tdet:{a:'3, 1; 1, 2'},
  teigen:{a:'2, 1; 1, 2'},
  identify:{a:'0, -1; 1, 0'}
 },
 graph2d:{
  points:{a:'-2, 1',b:'3, 2',c:'0, -2'},
  vectors:{a:'3, 1',b:'1, 2'},
  line:{a:'-1, -1',b:'3, 2'},
  triangle:{a:'0, 0',b:'4, 0',c:'2, 3'},
  circle:{a:'2, 0',b:'0, 2',c:'-2, 0'}
 },
 graph3d:{
  points:{a:'1, 0, 0',b:'0, 2, 0',c:'0, 0, 3'},
  vectors:{a:'1, 2, 0',b:'0, 1, 2',c:'2, 0, 1'},
  line:{a:'0, 0, 0',b:'2, 2, 1'},
  plane:{a:'2, 0, 0',b:'0, 2, 0',c:'0, 0, 2'},
  triangle:{a:'1, 0, 0',b:'0, 1, 0',c:'0, 0, 1'},
  cross:{a:'0, 0, 0',b:'1, 0, 0',c:'0, 1, 0'}
 },
 conics:{
  analyze:{equation:'x^2/25+y^2/9=1'},
  completeSquare:{quadraticExpression:'2x^2 + 8x + 5'},
  metricRelations:{metricType:'ellipse',metricA:'5',metricB:'3'},
  tangentParameter:{tangentConic:'y^2=8x',tangentLine:'y=x+k',tangentSymbol:'k'},
  batch:{equations:'x^2+y^2=4\nx^2/9-y^2/4=1\nx^2=4y'},
  ellipseEquilateral:{},
  hyperbolaEquilateral:{}
 },
 constraints:{
  complete:{a:'2,x,0;3,1,y;0,4,5',propertyA:'symmetric',b:'1,2,3;a,4,5;b,c,6',propertyB:'upper',expression:'A*B'},
  dimensions:{nRows:'4',nCols:'3',pCols:'5'},
  productDimensions:{aRows:'4',aCols:'2',bRows:'2',bCols:'3'},
  determinant:{detMatrix:'k, 1; 4, k',detSymbol:'k',detTarget:'0'},
  relatedDeterminant:{knownMatrix:'a, b; c, d',knownDet:'4',targetMatrix:'2a, 2b; 2c, 2d'},
  expressionDeterminant:{exprOrder:'2',exprDetA:'4',exprDetB:'-2',exprDetC:'',exprSymmetric:'',exprDet:'3*inv(A)*B^2'}
 },
 parameters:{
  orthogonal:{u:'1,2,k',v:'3,-1,2',symbol:'k'},
  coplanar:{u:'1,0,1',v:'0,1,1',w:'1,1,k',symbol:'k'},
  angle:{u:'1,0,0',v:'1,m,0',symbol:'m',angle:'60'},
  norm:{u:'k,2,2',v:'3,0,4',symbol:'k',normOffset:'1'},
  directed:{u:'1,2,0',direction:'0,3,4',magnitude:'10',sign:'positive',alpha:'2',beta:'1'},
  interpretTriple:{tripleCondition:'nonzero'},
  vectorAxioms:{vectorProperty:'scalarCompatibility'}
 },
 spatial:{
  lineEquation:{lineEquation:'(x+2)/3 = (y-1)/(-2) = z/5'},
  intersect:{point:'1,0,2',direction:'1,1,1',plane:'1,1,1,-9'},
  distancePlane:{point:'1,2,3',plane:'0,0,1,0'},
  distanceLine:{point:'0,0,3',point2:'0,0,0',direction:'1,0,0'},
  angle:{direction:'1,0,0',direction2:'1,1,0'},
  lineRelation:{point:'0,0,0',direction:'1,0,0',point2:'0,1,1',direction2:'0,1,0'},
  planeRelation:{plane:'1,1,1,-3',plane2:'1,-1,0,0'},
  linePoints:{point:'0,1',point2:'2,5'},
  lineUnknowns:{point:'0,1,2',point2:'2,2,0',directionPattern:'4, a, b',pointPattern:'6, t, p',unknownExpression:'a+b+t+p'},
  circleLine:{center:'0,0',radius:'5',line:'0,1,-3'}
 }
};
