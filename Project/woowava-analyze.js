/* Анализатор кода Woowava */

const VERSION = "0.1";

/* Проверка, полное ли кол-во аргументов */
if(process.argv.length != 4){ error("Пример использования: woowava-analyzer <input.wwv> <output.wwva>"); return; }

/* Входящий файл */
const InputFile  = process.argv[2];
/* Выходящий файл */
const OutputFile = process.argv[3];

console.log("Анализ Woowava начат!")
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
		
		/* Анализ кода */
		const Result = AnalyzeCode(code);
		
		console.log("Анализированная ифнормация =>");
		console.log(ArrayToString([InfoData, AnalyzedData]));
		
		console.log("Выходящий код =>");
		console.log(Line);
		console.log(Result);
		console.log(Line);
		
		fs.writeFile(OutputFile, Buffer.from(Result).toString("base64"), (error) => {
			if(error){ E("Произошла ошибка при записи файла [" + OutputFile + "]:", error.message); return; }
		});
	}catch(error){
		E("Произошла ошибка при анализе Woowava кода [" + InputFile + "]:", error.message);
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

/* Оригинальный код */
let OriginalCode = null;
/* Возвращаемый код */
let ResultCode   = null;

/* Анализированная информация */
let AnalyzedData = [];

/* Доп. информация */
let InfoData = {
	"AnalyzeVersion": VERSION,
	"FunctionArguments": {}
};

/* Анализ кода Woowava [code] */
function AnalyzeCode(code){
	OriginalCode = code;
	ResultCode   = code;
	
	/* Удаление лишнего */
	ResultCode = ResultCode.replace(/\t/g, "");
	ResultCode = ResultCode.replace(/\n\r/g, "<space>");
	ResultCode = ResultCode.replace(/\n/g, "");
	ResultCode = ResultCode.replace(/\r/g, "");
	
	console.log("Однострочная версия =>");
	console.log(ResultCode);
	console.log(Line);
	
	/* Анализ сегментов кода */
	let HasCode = true;
	while(HasCode){
		ResultCode = ResultCode.trim();
		HasCode = AnalyzeSegment(true);
	}
	
	if(ResultCode!==""){ throw new Error("Произошла неизвестная ошибка при анализе кода!\n Остаток => {\n\n" + ResultCode + "\n\n }"); }
	
	return JSON.stringify([InfoData, AnalyzedData]);
}

/* Анализирует сегмент кода */
function AnalyzeSegment(mainSource){
	if(GET_Comment  ()){ return true; }
	if(GET_Space	()){ return true; }
	if(GET_Tag	    ()){ return true; }
	if(GET_Assembler()){ return true; }
	if(mainSource){
		if(GET_Function()){ return true; }
		if(GET_Include ()){ return true; }
		if(GET_Value   ()){ return true; }
	}
	
	if(GET_Move        ()){ return true; }
	if(GET_Add         ()){ return true; }
	if(GET_Sub         ()){ return true; }
	if(GET_Inc         ()){ return true; }
	if(GET_Dec         ()){ return true; }
	
	if(GET_FunctionCall()){ return true; }
	
	return false;
}

/* Типы информации:
 * NL  : Новая строка (пустая строка)                :
 * C   : Комментарий                                 : ／* comment *／
 * A   : Вставка кода ассемблера                     : |mov ah, 0x0E|
 * iF  : Инициализация функции                       : function start(){  }
 * cF  : Вызов функции                               : start();
 * TAG : Тег (start - начало кода, end - конец кода) : <start>
 * I   : Доп. скрипт                                 : include test.asm;
 * M   : Приравнивание                               : al = 7;
 * P   : Добавление                                  : al += 3;
 * S   : Вычитание                                   : al -= 3;
 * V   : Глобальная переменная                       : value 8 test_value = 5;
 */

/* Получение: новой строки */
function GET_Space(){
	const Regex = /^<space>/;
	const Match = ResultCode.match(Regex);
	if(Match){
		AnalyzedData.push(["NL"]);
		
		ResultCode = ResultCode.replace(Regex, "");

		return true;
	}
	return false;
}

/* Получение: вставка кода ассемблера */
function GET_Assembler(){
	const Regex = /^\|([^|]*)\|/;
	const Match = ResultCode.match(Regex);
	if(Match){
		const Result = Match[0];
		AnalyzedData.push(["A",Result.slice(1,-1)]);

		ResultCode = ResultCode.replace(Regex, "");
		
		return true;
	}
	return false;
}

/* Получение: инициализация функции */
function GET_Function(){
	const Regex = /^function\s+([a-zA-Z_$][0-9a-zA-Z_$]*)\s*\(([^)]*)\)\s*\{([^}]*?)\}/;
	const Match = ResultCode.match(Regex);
	if(Match){
		const FunctionName	= Match[1];
		const FunctionArgs	= Match[2].split(',').map(arg => arg.trim()).filter(arg => arg);
		const FunctionContent = Match[3].trim();
		
		InfoData["FunctionArguments"][FunctionName] = FunctionArgs;
		
		let OldCode = ResultCode;
		let OldAnalyze = AnalyzedData;

		ResultCode = FunctionContent;
		AnalyzedData = [];
		
		let HasCode = true;
		while(HasCode){
			ResultCode = ResultCode.trim();
			HasCode = AnalyzeSegment(false);
		}
		
		const FunctionContentAnalyze = AnalyzedData;
		
		AnalyzedData = OldAnalyze;
		ResultCode = OldCode;
		
		AnalyzedData.push(["iF",FunctionName,FunctionArgs,FunctionContentAnalyze]);

		ResultCode = ResultCode.replace(Regex, "");
		
		return true;
	}
	return false;
}

/* Получение: вызов функции */
function GET_FunctionCall(){
	const Regex = /^([a-zA-Z_$][0-9a-zA-Z_$]*)\s*\(([^)]*)\)\s*;/;
	const Match = ResultCode.match(Regex);
	if (Match) {
		const FunctionName = Match[1];
		const FunctionArgs = Match[2].split(',').map(arg => arg.trim()).filter(arg => arg);

		AnalyzedData.push(["cF", FunctionName, FunctionArgs]);

		ResultCode = ResultCode.replace(Regex, "");

		return true;
	}
	return false;
}

/* Получение: комментарий */
function GET_Comment(){
	// Регулярное выражение для многострочных комментариев
	const multiLineRegex = /^\/\*[\s\S]*?\*\//;

	const multiLineMatch = ResultCode.match(multiLineRegex);
	if (multiLineMatch) {
		const comment = multiLineMatch[0];
		AnalyzedData.push(["C", comment.slice(2,-2).trim()]);

		ResultCode = ResultCode.replace(multiLineRegex, "");
		return true;
	}

	return false;
}

/* Получение: тег и его содержимое */
let T_Start = 0;
let T_End   = 0;
function GET_Tag(){
	const Regex = /^<([^>]*)>/;
	const Match = ResultCode.match(Regex);
	if (Match) {
		const TagContent = Match[1];
		
		if(TagContent==="start"){
			if(T_Start>0){ throw new Error("Тег <start> может быть только 1 раз в скрипте!"); }
			T_Start++;
		}else if(TagContent==="end"){
			if(T_Start<1){ throw new Error("Тег <end> может быть только вместе с тегом <start>!"); }
			if(T_End>=2){ throw new Error("Тег <end> может быть только 2 раза в скрипте!"); }
			T_End++;
		}
		
		AnalyzedData.push(["TAG", TagContent]);

		ResultCode = ResultCode.replace(Regex, "");
		return true;
	}
	return false;
}

/* Получение: загрузка доп. скрипта */
function GET_Include(){
	const Regex       = /^include\s+([^;]*);/;
	const RegexHeader = /\{([^}]*)\}/;
	const RegexFunc   = /([a-zA-Z_$][0-9a-zA-Z_$]*)\(([^)]*)\)/g;
	
	const Match = ResultCode.match(Regex);
	if (Match) {
		const FileName = Match[1].trim();

		AnalyzedData.push(["I", FileName]);

		ResultCode = ResultCode.replace(Regex, "");
		
		const MatchHeader = ResultCode.match(RegexHeader);
        if (MatchHeader) {
            const Header = MatchHeader[1].trim();
			ResultCode = ResultCode.replace(RegexHeader, "");
			
            const FunctionCalls = Header.match(RegexFunc);

            if (FunctionCalls) {
                const FunctionData = FunctionCalls.map(call => {
                    const [fullMatch, FunctionName, FunctionArgs] = call.match(/([a-zA-Z_$][0-9a-zA-Z_$]*)\(([^)]*)\)/);
                    const Args = FunctionArgs.split(',').map(arg => arg.trim()).filter(arg => arg);
                    return [FunctionName, Args];
                });

				FunctionData.forEach(FuncInfo => {
					if(!InfoData["FunctionArguments"][FuncInfo[0]]){
						InfoData["FunctionArguments"][FuncInfo[0]] = FuncInfo[1];
					}
				});
            }
        }
		return true;
	}
	return false;
}

/* Получение: приравнивания */
function GET_Move(){
	const Regex = /^\s*([^=\s;]+)\s*=\s*([^;]+);/;
    const Match = ResultCode.match(Regex);

    if (Match) {
        const VariableName  = Match[1].trim();
        const VariableValue = Match[2].trim();

        AnalyzedData.push(["M", VariableName, VariableValue]);

        ResultCode = ResultCode.replace(Regex, "");
        return true;
    }
    return false;
}

/* Получение: добавление */
function GET_Add() {
    const Regex = /^([a-zA-Z_$][0-9a-zA-Z_$]*)\s*\+=\s*([^;]*);/;
    const Match = ResultCode.match(Regex);

    if (Match) {
        const VariableName   = Match[1].trim();
        const IncrementValue = Match[2].trim();

        AnalyzedData.push(["P", VariableName, IncrementValue]);

        ResultCode = ResultCode.replace(Regex, "");
        return true;
    }
    return false;
}

/* Получение: вычитание */
function GET_Sub() {
    const Regex = /^([a-zA-Z_$][0-9a-zA-Z_$]*)\s*\-=\s*([^;]*);/;
    const Match = ResultCode.match(Regex);

    if (Match) {
        const VariableName   = Match[1].trim();
        const IncrementValue = Match[2].trim();

        AnalyzedData.push(["S", VariableName, IncrementValue]);

        ResultCode = ResultCode.replace(Regex, "");
        return true;
    }
    return false;
}

/* Получение: добавление 1 */
function GET_Inc() {
    const Regex = /^([a-zA-Z_$][0-9a-zA-Z_$]*)\s*\+\+;/;
    const Match = ResultCode.match(Regex);

    if (Match) {
        const VariableName = Match[1].trim();

        AnalyzedData.push(["P", VariableName, "1"]);

        ResultCode = ResultCode.replace(Regex, "");
        return true;
    }
    return false;
}

/* Получение: вычитание 1 */
function GET_Dec() {
    const Regex = /^([a-zA-Z_$][0-9a-zA-Z_$]*)\s*--;/;
    const Match = ResultCode.match(Regex);

    if (Match) {
        const VariableName = Match[1].trim();

        AnalyzedData.push(["S", VariableName, "1"]);

        ResultCode = ResultCode.replace(Regex, "");
        return true;
    }
    return false;
}

/* Получение: глобальная переменная */
function GET_Value() {
    const Regex = /^value\s+(\d+)\s+([a-zA-Z_$][0-9a-zA-Z_$]*)\s*=\s*([^;]*);/;
    const Match = ResultCode.match(Regex);

    if (Match) {
        const VariableType  = Match[1].trim();
        const VariableName  = Match[2].trim();
        const VariableValue = Match[3].trim();

        AnalyzedData.push(["V", VariableType, VariableName, VariableValue]);

        ResultCode = ResultCode.replace(Regex, "");
        return true;
    }
    return false;
}