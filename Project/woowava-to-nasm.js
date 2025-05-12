/* Конвертер анализ кода Woowava в NASM */

const VERSION = "0.1";

/* Проверка, полное ли кол-во аргументов */
if(process.argv.length != 4){ error("Пример использования: woowava-to-nasm <input.wwva> <output.asm>"); return; }

/* Входящий файл */
const InputFile  = process.argv[2];
/* Выходящий файл */
const OutputFile = process.argv[3];

console.log("Конвертация Woowava в NASM начата!")
const fs = require("fs");

const Line = "-".repeat(50);

/* Чтение входящего файла */
fs.readFile(InputFile, "utf8", (error, code) => {
	if(error){ E("Произошла ошибка при чтении файла [" + InputFile + "]:", error.message); return; }
	try{
		console.log("Входящий код =>");
		console.log(Line);
		console.log(code);
		console.log(Line);
		
		/* Получение анализа */
		const Data = ReadAnalyze(code);
		InfoData     = Data[0];
		AnalyzedData = Data[1];
		console.log("Полученная информация =>");
		console.log(ArrayToString([InfoData, AnalyzedData]));

		/* Конвертация */
		const Result = Convert();
		
		console.log("Выходящий код =>");
		console.log(Line);
		console.log(Result);
		console.log(Line);
		
		fs.writeFile(OutputFile, Result, (error) => {
			if(error){ E("Произошла ошибка при записи файла [" + OutputFile + "]:", error.message); return; }
		});
	}catch(error){
		E("Произошла ошибка при конвертации Woowava кода в NASM [" + InputFile + "]:", error.message);
		if(error.stack){
			E(error.stack);
		}
	}
});

function E(message){ console.error("\x1b[31m", message, "\x1b[0m"); }

function ArrayToString(data, indent = 0) {
	function ObjectToString(obj, indent = 0) {
		const tab = "    ".repeat(indent);

		if (Object.keys(obj).length === 0) return "{}";

		let Result = "{\n";

		const keys = Object.keys(obj);
		for (let i = 0; i < keys.length; i++) {
			const key = keys[i];
			const value = obj[key];
			const line = value instanceof Object
				? Array.isArray(value)
					? ArrayToString(value, indent + 1)
					: ObjectToString(value, indent + 1)
				: typeof value === "string"
					? `"${value}"`
					: value;

			Result += `${"    ".repeat(indent + 1)}"${key}": ${line}${i < keys.length - 1 ? "," : ""}\n`;
		}

		Result += `${tab}}`;
		return Result;
	}
	
    const tab = "    ".repeat(indent);

    if (Array.isArray(data)) {
        if (data.length === 0) return "[]";

        const flatSimple = data.every(
            el => !Array.isArray(el) && !(el instanceof Object) || el.length === 0
        );

        if (flatSimple) {
            const inner = data.map(el => {
                if (Array.isArray(el)) {
                    return ArrayToString(el, indent + 1);
                } else if (el instanceof Object) {
                    return ObjectToString(el, indent + 1);
                } else {
                    return typeof el === "string" ? `"${el}"` : el;
                }
            }).join(", ");

            return `[${inner}]`;
        }

        let Result = "[\n";

        for (let i = 0; i < data.length; i++) {
            const value = data[i];
            const line = Array.isArray(value)
                ? ArrayToString(value, indent + 1)
                : value instanceof Object
                    ? ObjectToString(value, indent + 1)
                    : typeof value === "string"
                        ? `"${value}"`
                        : value;

            Result += `${"    ".repeat(indent + 1)}${line}${i < data.length - 1 ? "," : ""}\n`;
        }

        Result += `${tab}]`;
        return Result;
    } else if (data instanceof Object) {
        return ObjectToString(data, indent);
    } else {
        return typeof data === "string" ? `"${data}"` : data;
    }
}

/* --------------------------------------------------------------------------------- */

/* Анализированная информация */
let AnalyzedData = [];

/* Доп. информация */
let InfoData = {};

function ReadAnalyze(AnalyzedCode){
	const Decoded = Buffer.from(AnalyzedCode, "base64").toString("utf-8");
	return JSON.parse(Decoded);
}

/* --------------------------------------------------------------------------------- */

/* Уже встречался тег <end>? */
let IncludeTagEnd = false;

/* Внутри функции? нужно для обозначения табуляции */
let InsideFunc = 0;

/* Конвертированный код в NASM */
let ResultNASM = "";

/* Является ли строка переменной */
function ThatValue(str){
	const F = str[0];
	
	if(F==="0"||F==="1"||F==="2"||F==="3"||F==="4"||F==="5"||F==="6"||F==="7"||F==="8"||F==="9"||F==="."||F==="'"||F==="\""){
		return false;
	}
	
	const Registers = [
		"al", "ah", "al", "bl", "bh", "bl", "cl", "ch", "cl", "dl", "dh", "dl", "spl", "bpl", "sil", "dil", "r8b", "r9b", "r10b", "r11b", "r12b", "r13b", "r14b", "r15b",
		"ax", "bx", "cx", "dx", "sp", "bp", "si", "di", "r8w", "r9w", "r10w", "r11w", "r12w", "r13w", "r14w", "r15w",
		"eax", "ebx", "ecx", "edx", "esp", "ebp", "esi", "edi", "r8d", "r9d", "r10d", "r11d", "r12d", "r13d", "r14d", "r15d",
		"rax", "rbx", "rcx", "rdx", "rsp", "rbp", "rsi", "rdi", "r8", "r9", "r10", "r11", "r12", "r13", "r14", "r15"
	];
	if(Registers.includes(str)){ return false; }
	
	return true;
}

/* Изменение с новых регистров на старые */
function ConvertRegisters(str, checkvaluetypes = false){
	const ConvertRegistersTable = {
		/* 8-bit */
		"a8a": "al",
		"a8b": "ah",
		"a8" : "al",
		"b8a": "bl",
		"b8b": "bh",
		"b8" : "bl",
		"c8a": "cl",
		"c8b": "ch",
		"c8" : "cl",
		"d8a": "dl",
		"d8b": "dh",
		"d8" : "dl",
		"e8" : "spl",
		"f8" : "bpl",
		"g8" : "sil",
		"h8" : "dil",
		"i8" : "r8b",
		"j8" : "r9b",
		"k8" : "r10b",
		"l8" : "r11b",
		"m8" : "r12b",
		"n8" : "r13b",
		"o8" : "r14b",
		"p8" : "r15b",
		
		/* 16-bit */
		"a16": "ax",
		"b16": "bx",
		"c16": "cx",
		"d16": "dx",
		"e16": "sp",
		"f16": "bp",
		"g16": "si",
		"h16": "di",
		"i16": "r8w",
		"j16": "r9w",
		"k16": "r10w",
		"l16": "r11w",
		"m16": "r12w",
		"n16": "r13w",
		"o16": "r14w",
		"p16": "r15w",
		
		/* 32-bit */
		"a32": "eax",
		"b32": "ebx",
		"c32": "ecx",
		"d32": "edx",
		"e32": "esp",
		"f32": "ebp",
		"g32": "esi",
		"h32": "edi",
		"i32": "r8d",
		"j32": "r9d",
		"k32": "r10d",
		"l32": "r11d",
		"m32": "r12d",
		"n32": "r13d",
		"o32": "r14d",
		"p32": "r15d",
		
		/* 32-bit */
		"a64": "rax",
		"b64": "rbx",
		"c64": "rcx",
		"d64": "rdx",
		"e64": "rsp",
		"f64": "rbp",
		"g64": "rsi",
		"h64": "rdi",
		"i64": "r8",
		"j64": "r9",
		"k64": "r10",
		"l64": "r11",
		"m64": "r12",
		"n64": "r13",
		"o64": "r14",
		"p64": "r15"
	};
	
	const ConvertRegistersTableEqual = {...ConvertRegistersTable};
	if(checkvaluetypes){
		ConvertRegistersTableEqual["8" ] = "db";
		ConvertRegistersTableEqual["16"] = "dw";
		ConvertRegistersTableEqual["32"] = "dd";
		ConvertRegistersTableEqual["64"] = "dq";
	}
	
	let Result = null;
	
	if(ConvertRegistersTableEqual[str]){ Result = ConvertRegistersTableEqual[str]; }
	
	if(Result===null){
		const Regex = new RegExp(Object.keys(ConvertRegistersTable).join("|"), "g");
		Result = str.replace(Regex, Match => ConvertRegistersTable[Match]);
	}
	
	if(!checkvaluetypes){
		if(ThatValue(Result)){
			Result = "[" + Result + "]";
		}
	}
	
	return Result;
}

function ConvertElement(Obj){
	const Type = Obj[0];
	
	function getTab(){ return "\t".repeat(InsideFunc); }
	let tab = getTab();
		
	if(Type==="NL"){
		ResultNASM += tab + "\n";
	}else if(Type==="A"){
		ResultNASM += tab + ConvertRegisters(Obj[1], true) + "\n";
	}else if(Type==="C"){
		ResultNASM += tab + "; " + Obj[1] + "\n";
	}else if(Type==="TAG"){
		const Tag = Obj[1];
		if(Tag==="start"){
			ResultNASM += "__start__:\n";
			InsideFunc = 1;
		}else if(Tag==="end"){
			if(!IncludeTagEnd){
				ResultNASM += tab + "jmp __end__\n";
				InsideFunc = 0;
			}else{
				ResultNASM += "__end__:\n";
			}
			IncludeTagEnd = true;
		}
	}else if(Type==="cF"){
		let FuncArgs = InfoData["FunctionArguments"][Obj[1]];
		for(let i = 0; i < Obj[2].length; i++){
			let Arg = Obj[2][i];
			let ArgInfo = FuncArgs[i];
			if(ArgInfo !== Arg){
				ResultNASM += tab + "mov " + ConvertRegisters(ArgInfo) + ", " + ConvertRegisters(Arg) + "\n";
			}
		}
		ResultNASM += tab + "call " + Obj[1] + "\n";
	}else if(Type==="iF"){
		ResultNASM += Obj[1] + ":\n";
		InsideFunc = 1;
		for(let i = 0; i < Obj[3].length; i++){
			ConvertElement(Obj[3][i]);
		}
		ResultNASM += getTab() + "ret\n";
		InsideFunc = 0;
	}else if(Type==="I"){
		ResultNASM += "%include \"" + Obj[1] + "\"\n";
	}else if(Type==="M"){
		ResultNASM += tab + "mov " + ConvertRegisters(Obj[1]) + ", " + ConvertRegisters(Obj[2]) + "\n";
	}else if(Type==="P"){
		if(Obj[2]==="1"){
			ResultNASM += tab + "inc " + ConvertRegisters(Obj[1]) + "\n";
		}else{
			ResultNASM += tab + "add " + ConvertRegisters(Obj[1]) + ", " + ConvertRegisters(Obj[2]) + "\n";
		}
	}else if(Type==="S"){
		if(Obj[2]==="1"){
			ResultNASM += tab + "dec " + ConvertRegisters(Obj[1]) + "\n";
		}else{
			ResultNASM += tab + "sub " + ConvertRegisters(Obj[1]) + ", " + ConvertRegisters(Obj[2]) + "\n";
		}
	}else if(Type==="V"){
		ResultNASM += Obj[2] + " " + ConvertRegisters(Obj[1],true) + " " + Obj[3] + "\n";
	}else{
		ResultNASM += tab + "; !!!WIP!!! Type [" + Type + "]\n";
	}
}

function Convert(){
	ResultNASM = "; Analyzed from Woowava-Analyze " + InfoData["AnalyzeVersion"] + " | Converted from Woowava-to-nasm " + VERSION + "\n";
	
	for(let i = 0; i < AnalyzedData.length; i++){
		ConvertElement(AnalyzedData[i]);
	}
	
	if(ResultNASM.endsWith("\n")){ ResultNASM = ResultNASM.slice(0,-1); }
	
	return ResultNASM;
}