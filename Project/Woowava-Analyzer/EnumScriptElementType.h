#ifndef ENUM_SCRIPT_ELEMENT_TYPE_H
#define ENUM_SCRIPT_ELEMENT_TYPE_H

enum class ScriptElementType {
	/* Числый ассемблерный код
	примеры:
	|org 0x7C00
	|times 510-($-$$) db 0
	|dw 0XAA55
	*/
	ClearAssembler,
	/* Создающее
	примеры:
	function start(){
	*/
	Realisation,
	/* Запускающее
	примеры:
	start();
	*/
	Run
};

#endif